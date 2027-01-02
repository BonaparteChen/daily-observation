/**
 * qdaily-wish-relay — Cloudflare Worker for Qdaily AI Wish Pool submissions.
 *
 * Security & reliability pipeline:
 *   1. Strict route (/submit) and CORS origin whitelist check
 *   2. Content-Type & 16 KB dual body size hard limit
 *   3. Silent honeypot drop (`hp`)
 *   4. Strict Unicode code-point field validation
 *   5. Read-only IP-hash rate-limit pre-check (3/10m, 10/24h)
 *   6. Cloudflare Turnstile server-side verification
 *   7. IP-hash rate-limit increment (only after Turnstile succeeds)
 *   8. Persist to KV `WISH_BUFFER` first (TTL 30d), then send structured MIME email via `SEND_EMAIL`
 *   9. Immediate retry (500 ms) + Cron retry (`*\/30 * * * *`, up to 6 attempts) + `dead_letter` alert
 *
 * NOTE: This source is delivered as code template only and has NOT been deployed yet.
 * Complete CF-CHECKLIST.md before deploying.
 */

import {
  formatShanghaiTimestamp,
  generateSubId,
  isHoneypotTriggered,
  validatePayload,
} from "./validation.js";
import {
  buildEmailBody,
  buildEmailSubject,
  buildRawMime,
} from "./mime.js";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://superai.yygdao.com",
  "https://qdaily.yygdao.com",
];
const DEFAULT_MAIL_FROM = "wish-noreply@yygdao.com";
const DEFAULT_MAIL_TO = "gunson@muse.ai";
const DEFAULT_IP_HASH_SALT = "qdaily-wish-relay-v1";
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const MAX_BODY_BYTES = 16384; // 16 KB hard limit
const RATE_LIMIT_10M_MAX = 3;
const RATE_LIMIT_10M_TTL = 600; // 10 minutes in seconds
const RATE_LIMIT_24H_MAX = 10;
const RATE_LIMIT_24H_TTL = 86400; // 24 hours in seconds

const PENDING_TTL = 30 * 86400; // 30 days
const DELIVERED_TTL = 7 * 86400; // 7 days
const IMMEDIATE_RETRY_DELAY_MS = 500;
const MAX_ATTEMPTS = 6;

const textEncoder = new TextEncoder();

/**
 * Build allowed origin set. Default allows `https://superai.yygdao.com` and legacy `https://qdaily.yygdao.com`.
 * Optional `env.EXTRA_ALLOWED_ORIGIN` is only for temporary local dev debugging.
 * @param {object} env
 * @returns {Set<string>}
 */
function getAllowedOrigins(env) {
  const allowed = new Set(DEFAULT_ALLOWED_ORIGINS);
  if (env && typeof env.EXTRA_ALLOWED_ORIGIN === "string") {
    for (const part of env.EXTRA_ALLOWED_ORIGIN.split(",")) {
      const origin = part.trim();
      if (origin) {
        allowed.add(origin);
      }
    }
  }
  return allowed;
}

/**
 * Build a JSON Response, optionally attaching CORS headers for whitelisted origins.
 * @param {number} status
 * @param {object} payload
 * @param {string | null} [corsOrigin]
 * @param {Record<string, string>} [extraHeaders]
 * @returns {Response}
 */
function jsonResponse(status, payload, corsOrigin = null, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  };
  if (corsOrigin) {
    headers["Access-Control-Allow-Origin"] = corsOrigin;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

/**
 * Read request body up to `maxBytes` using streaming reader to reject oversized
 * chunked requests without buffering unbounded memory.
 * @param {Request} request
 * @param {number} maxBytes
 * @returns {Promise<Uint8Array | null>} Returns null when body exceeds `maxBytes`.
 */
async function readBodyLimited(request, maxBytes) {
  if (!request.body) {
    return new Uint8Array(0);
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (!value) {
      continue;
    }
    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // Ignore cancel errors on oversized streams.
      }
      return null;
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

/**
 * Compute salted one-way SHA-256 hash of client IP (first 32 hex chars).
 * Raw IP is never stored in KV.
 * @param {string} ip
 * @param {string} salt
 * @returns {Promise<string>}
 */
async function hashClientIp(ip, salt) {
  const data = textEncoder.encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Read current rate-limit window keys and counts without incrementing.
 * @param {object} kv
 * @param {string} ipHash
 * @param {number} [nowMs]
 */
async function getRateLimitState(kv, ipHash, nowMs = Date.now()) {
  const nowSec = Math.floor(nowMs / 1000);
  const win10m = Math.floor(nowSec / RATE_LIMIT_10M_TTL);
  const win24h = Math.floor(nowSec / RATE_LIMIT_24H_TTL);
  const key10m = `rl:10m:${ipHash}:${win10m}`;
  const key24h = `rl:24h:${ipHash}:${win24h}`;

  const [raw10m, raw24h] = await Promise.all([kv.get(key10m), kv.get(key24h)]);
  const count10m = raw10m ? parseInt(raw10m, 10) || 0 : 0;
  const count24h = raw24h ? parseInt(raw24h, 10) || 0 : 0;

  if (count10m >= RATE_LIMIT_10M_MAX) {
    const retryAfter = RATE_LIMIT_10M_TTL - (nowSec % RATE_LIMIT_10M_TTL);
    return { limited: true, retryAfter, key10m, key24h, count10m, count24h };
  }
  if (count24h >= RATE_LIMIT_24H_MAX) {
    const retryAfter = RATE_LIMIT_24H_TTL - (nowSec % RATE_LIMIT_24H_TTL);
    return { limited: true, retryAfter, key10m, key24h, count10m, count24h };
  }
  return { limited: false, retryAfter: 0, key10m, key24h, count10m, count24h };
}

/**
 * Increment both 10-minute and 24-hour IP-hash rate-limit counters.
 * @param {object} kv
 * @param {{ key10m: string, key24h: string, count10m: number, count24h: number }} state
 */
async function incrementRateLimit(kv, state) {
  await Promise.all([
    kv.put(state.key10m, String(state.count10m + 1), {
      expirationTtl: RATE_LIMIT_10M_TTL,
    }),
    kv.put(state.key24h, String(state.count24h + 1), {
      expirationTtl: RATE_LIMIT_24H_TTL,
    }),
  ]);
}

/**
 * Verify Cloudflare Turnstile token against siteverify API.
 * @param {string} secret
 * @param {string} token
 * @param {string | null} remoteIp
 * @returns {Promise<boolean>}
 */
async function verifyTurnstile(secret, token, remoteIp) {
  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp && remoteIp !== "unknown") {
    form.set("remoteip", remoteIp);
  }

  const resp = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  if (!resp.ok) {
    return false;
  }
  const result = await resp.json();
  return Boolean(result && result.success === true);
}

/**
 * Sleep helper for immediate retry backoff.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * List all `wish:` records in KV using cursor pagination.
 * @param {object} kv
 * @returns {Promise<Array<{ key: string, record: object }>>}
 */
async function listAllWishRecords(kv) {
  const records = [];
  let cursor = undefined;

  while (true) {
    const page = cursor
      ? await kv.list({ prefix: "wish:", cursor })
      : await kv.list({ prefix: "wish:" });
    const keys = Array.isArray(page.keys) ? page.keys : [];
    for (const entry of keys) {
      const raw = await kv.get(entry.name);
      if (!raw) {
        continue;
      }
      try {
        const record = JSON.parse(raw);
        if (record && typeof record === "object") {
          records.push({ key: entry.name, record });
        }
      } catch {
        // Ignore corrupted KV entries so other wishes still deliver.
      }
    }
    if (page.list_complete !== false && !page.cursor) {
      break;
    }
    if (page.list_complete === true) {
      break;
    }
    cursor = page.cursor;
    if (!cursor) {
      break;
    }
  }

  return records;
}

/**
 * Construct an EmailMessage via Cloudflare's built-in `cloudflare:email` module,
 * or via an optional test factory `env.__createEmailMessage`.
 * @param {object} env
 * @param {string} from
 * @param {string} to
 * @param {string} rawMime
 */
async function createEmailMessage(env, from, to, rawMime) {
  if (typeof env.__createEmailMessage === "function") {
    return env.__createEmailMessage(from, to, rawMime);
  }
  const { EmailMessage } = await import("cloudflare:email");
  return new EmailMessage(from, to, rawMime);
}

/**
 * Send one wish record via `env.SEND_EMAIL`.
 * @param {object} env
 * @param {object} record
 * @param {Array<{ sub_id: string }>} deadLetters
 */
async function sendWishEmail(env, record, deadLetters) {
  if (!env.SEND_EMAIL || typeof env.SEND_EMAIL.send !== "function") {
    throw new Error("SEND_EMAIL binding is missing");
  }
  const mailFrom = env.MAIL_FROM || DEFAULT_MAIL_FROM;
  const mailTo = env.MAIL_TO || DEFAULT_MAIL_TO;
  const subject = buildEmailSubject(record.payload.wish, record.sub_id);
  const body = buildEmailBody(record, deadLetters);
  const rawMime = buildRawMime({
    from: mailFrom,
    to: mailTo,
    subject,
    body,
    subId: record.sub_id,
    date: new Date(),
  });
  const msg = await createEmailMessage(env, mailFrom, mailTo, rawMime);
  await env.SEND_EMAIL.send(msg);
}

/**
 * Format an error object into a short bounded string for KV logging.
 * @param {unknown} err
 * @returns {string}
 */
function formatError(err) {
  if (err instanceof Error) {
    return err.message.slice(0, 300);
  }
  return String(err).slice(0, 300);
}

/**
 * Persist a wish record to `WISH_BUFFER`.
 * @param {object} kv
 * @param {object} record
 * @param {number} ttl
 */
async function saveWishRecord(kv, record, ttl) {
  await kv.put(`wish:${record.sub_id}`, JSON.stringify(record), {
    expirationTtl: ttl,
  });
}

/**
 * Handle incoming HTTP requests.
 * @param {Request} request
 * @param {object} env
 * @param {object} [ctx]
 * @returns {Promise<Response>}
 */
async function handleFetch(request, env, ctx) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const origin = request.headers.get("Origin");
  const allowedOrigins = getAllowedOrigins(env);
  const isAllowedOrigin = Boolean(origin && allowedOrigins.has(origin));

  if (url.pathname === "/geo") {
    if (method === "OPTIONS") {
      if (!isAllowedOrigin) {
        return jsonResponse(403, { ok: false, error: "forbidden_origin" });
      }
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin",
        },
      });
    }

    if (method !== "GET") {
      return jsonResponse(
        405,
        { ok: false, error: "method_not_allowed" },
        isAllowedOrigin ? origin : null,
        { Allow: "GET, OPTIONS" }
      );
    }

    const rawCountry =
      request.cf && typeof request.cf.country === "string"
        ? request.cf.country.trim().toUpperCase()
        : "";
    const country =
      /^[A-Z]{2}$/.test(rawCountry) && rawCountry !== "XX" ? rawCountry : "";

    return jsonResponse(
      200,
      { country },
      isAllowedOrigin ? origin : null,
      { "Cache-Control": "no-store" }
    );
  }

  if (url.pathname !== "/submit") {
    return jsonResponse(404, { ok: false, error: "not_found" });
  }

  if (method === "OPTIONS") {
    if (!isAllowedOrigin) {
      return jsonResponse(403, { ok: false, error: "forbidden_origin" });
    }
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin",
      },
    });
  }

  if (method !== "POST") {
    return jsonResponse(
      405,
      { ok: false, error: "method_not_allowed" },
      isAllowedOrigin ? origin : null,
      { Allow: "POST, OPTIONS" }
    );
  }

  // Strictly enforce Origin whitelist on POST /submit.
  if (!isAllowedOrigin) {
    return jsonResponse(403, { ok: false, error: "forbidden_origin" });
  }

  // Require application/json Content-Type.
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonResponse(415, { ok: false, error: "unsupported_media_type" }, origin);
  }

  // 16 KB hard limit check #1: Content-Length header.
  const contentLengthHeader = request.headers.get("Content-Length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return jsonResponse(413, { ok: false, error: "payload_too_large" }, origin);
    }
  }

  // 16 KB hard limit check #2: actual streamed bytes (defends against chunked bypass).
  const rawBytes = await readBodyLimited(request, MAX_BODY_BYTES);
  if (rawBytes === null) {
    return jsonResponse(413, { ok: false, error: "payload_too_large" }, origin);
  }

  // Strict UTF-8 decode and JSON parse.
  let body;
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const text = decoder.decode(rawBytes);
    body = JSON.parse(text);
  } catch {
    return jsonResponse(400, { ok: false, error: "invalid_json" }, origin);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse(400, { ok: false, error: "invalid_json" }, origin);
  }

  // Honeypot silent drop: return fake 200 without KV write, Turnstile call, or email send.
  if (isHoneypotTriggered(body)) {
    return jsonResponse(200, { ok: true }, origin);
  }

  // Strict field validation.
  const validated = validatePayload(body, { turnstileRequired: env.TURNSTILE_DISABLED !== "true" });
  if (!validated.ok) {
    return jsonResponse(
      400,
      { ok: false, error: validated.error, field: validated.field },
      origin
    );
  }

  if (!env.WISH_BUFFER) {
    return jsonResponse(500, { ok: false, error: "server_misconfigured" }, origin);
  }

  if (env.TURNSTILE_DISABLED !== "true" && !env.TURNSTILE_SECRET_KEY) {
    return jsonResponse(500, { ok: false, error: "server_misconfigured" }, origin);
  }

  // Compute salted SHA-256 hash of client IP (no raw IP stored in KV).
  const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await hashClientIp(
    clientIp,
    env.IP_HASH_SALT || DEFAULT_IP_HASH_SALT
  );

  // Optional native Cloudflare Rate Limiting binding check.
  if (env.WISH_RATE_LIMITER && typeof env.WISH_RATE_LIMITER.limit === "function") {
    const nativeRl = await env.WISH_RATE_LIMITER.limit({ key: ipHash });
    if (!nativeRl || nativeRl.success === false) {
      return jsonResponse(
        429,
        { ok: false, error: "rate_limited" },
        origin,
        { "Retry-After": String(RATE_LIMIT_10M_TTL) }
      );
    }
  }

  // Read-only KV rate-limit check before calling Turnstile siteverify.
  const rlState = await getRateLimitState(env.WISH_BUFFER, ipHash);
  if (rlState.limited) {
    return jsonResponse(
      429,
      { ok: false, error: "rate_limited" },
      origin,
      { "Retry-After": String(rlState.retryAfter) }
    );
  }

  // Verify Cloudflare Turnstile token server-side (skipped while TURNSTILE_DISABLED=true).
  let turnstileOk = env.TURNSTILE_DISABLED === "true";
  if (!turnstileOk) {
    try {
      turnstileOk = await verifyTurnstile(
        env.TURNSTILE_SECRET_KEY,
        validated.data.cf_turnstile_token,
        clientIp
      );
    } catch {
      turnstileOk = false;
    }
  }
  if (!turnstileOk) {
    return jsonResponse(400, { ok: false, error: "turnstile_failed" }, origin);
  }

  // Increment IP-hash rate-limit counters only after Turnstile passes.
  await incrementRateLimit(env.WISH_BUFFER, rlState);

  // Persist to KV FIRST (anti-loss guarantee).
  const now = new Date();
  const subId = generateSubId(now);
  const { iso: submittedAt } = formatShanghaiTimestamp(now);
  const record = {
    sub_id: subId,
    submitted_at: submittedAt,
    status: "pending",
    attempts: 0,
    last_error: null,
    delivered_at: null,
    payload: {
      platform: validated.data.platform,
      platform_nickname: validated.data.platform_nickname,
      comment_confirmed: true,
      wish: validated.data.wish,
      scene: validated.data.scene,
      goal: validated.data.goal,
      tried: validated.data.tried,
      contact: validated.data.contact,
      anonymity: validated.data.anonymity,
      consent: true,
      lang: validated.data.lang,
    },
  };
  await saveWishRecord(env.WISH_BUFFER, record, PENDING_TTL);

  // Collect dead-letter backlog so alert line can ride on this outgoing email.
  let deadLetters = [];
  try {
    const allRecords = await listAllWishRecords(env.WISH_BUFFER);
    deadLetters = allRecords
      .map((entry) => entry.record)
      .filter((r) => r.status === "dead_letter");
  } catch {
    deadLetters = [];
  }

  // Attempt delivery immediately (up to 2 tries on request path).
  let delivered = false;
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    record.attempts = attempt;
    try {
      await sendWishEmail(env, record, deadLetters);
      delivered = true;
      lastError = null;
      break;
    } catch (err) {
      lastError = formatError(err);
      if (attempt < 2) {
        await sleep(IMMEDIATE_RETRY_DELAY_MS);
      }
    }
  }

  if (delivered) {
    record.status = "delivered";
    record.delivered_at = formatShanghaiTimestamp(new Date()).iso;
    record.last_error = null;
    await saveWishRecord(env.WISH_BUFFER, record, DELIVERED_TTL);
  } else {
    record.status = "pending";
    record.last_error = lastError;
    await saveWishRecord(env.WISH_BUFFER, record, PENDING_TTL);
  }

  // Never expose internal sub_id to the frontend; return 200 once safely buffered in KV.
  return jsonResponse(200, { ok: true }, origin);
}

/**
 * Scheduled cron handler (every 30 minutes) to retry pending KV records.
 * Marks a record `dead_letter` once cumulative `attempts >= 6`.
 * @param {object} event
 * @param {object} env
 * @param {object} [ctx]
 */
async function handleScheduled(event, env, ctx) {
  if (!env || !env.WISH_BUFFER) {
    return;
  }

  const allEntries = await listAllWishRecords(env.WISH_BUFFER);
  const deadLetters = allEntries
    .map((entry) => entry.record)
    .filter((r) => r.status === "dead_letter");
  const pendingRecords = allEntries
    .map((entry) => entry.record)
    .filter((r) => r.status === "pending");

  for (const record of pendingRecords) {
    record.attempts = (Number(record.attempts) || 0) + 1;
    try {
      await sendWishEmail(env, record, deadLetters);
      record.status = "delivered";
      record.delivered_at = formatShanghaiTimestamp(new Date()).iso;
      record.last_error = null;
      await saveWishRecord(env.WISH_BUFFER, record, DELIVERED_TTL);
    } catch (err) {
      record.last_error = formatError(err);
      if (record.attempts >= MAX_ATTEMPTS) {
        record.status = "dead_letter";
        deadLetters.push(record);
      } else {
        record.status = "pending";
      }
      await saveWishRecord(env.WISH_BUFFER, record, PENDING_TTL);
    }
  }
}

export default {
  fetch(request, env, ctx) {
    return handleFetch(request, env, ctx);
  },
  scheduled(event, env, ctx) {
    return handleScheduled(event, env, ctx);
  },
};
