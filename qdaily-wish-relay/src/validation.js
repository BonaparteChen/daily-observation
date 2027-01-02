/**
 * Pure input normalization, honeypot detection, validation, and ID helpers
 * for the qdaily-wish-relay Cloudflare Worker.
 */

const CONTROL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const VALID_PLATFORMS = new Set(["xiaohongshu", "wechat", "twitter", "linkedin"]);
const VALID_ANONYMITY = new Set(["nickname", "anonymous"]);

/**
 * Normalize line endings to "\n", strip ASCII control chars (except "\n"), and trim.
 * @param {unknown} val
 * @returns {string}
 */
export function cleanStr(val) {
  return String(val)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(CONTROL_CHARS_RE, "")
    .trim();
}

/**
 * Unicode code-point length (matches frontend `[...str].length`).
 * @param {string} str
 * @returns {number}
 */
export function codePointLength(str) {
  return [...str].length;
}

/**
 * Returns true if the honeypot field `hp` indicates a bot submission.
 * Any non-string value (other than undefined/null) or non-empty trimmed string triggers silent drop.
 * @param {Record<string, unknown>} body
 * @returns {boolean}
 */
export function isHoneypotTriggered(body) {
  if (!Object.prototype.hasOwnProperty.call(body, "hp")) {
    return false;
  }
  const hp = body.hp;
  if (hp === undefined || hp === null) {
    return false;
  }
  if (typeof hp !== "string") {
    return true;
  }
  return hp.trim() !== "";
}

/**
 * Validate and normalize a parsed JSON request body.
 * @param {Record<string, unknown>} body
 * @returns {{ ok: true, data: { platform: "xiaohongshu" | "wechat" | "twitter" | "linkedin", platform_nickname: string, comment_confirmed: true, wish: string, scene: string, goal: string, tried: string, contact: string, anonymity: "nickname" | "anonymous", consent: true, lang: "zh" | "en", cf_turnstile_token: string } } | { ok: false, error: string, field: string }}
 */
export function validatePayload(body, options = {}) {
  const turnstileRequired = options.turnstileRequired !== false;
  if (body.consent !== true) {
    return { ok: false, error: "consent_required", field: "consent" };
  }

  if (typeof body.wish !== "string") {
    return { ok: false, error: "invalid_field", field: "wish" };
  }
  const wish = cleanStr(body.wish);
  const wishLen = codePointLength(wish);
  if (wishLen < 4 || wishLen > 120) {
    return { ok: false, error: "invalid_field", field: "wish" };
  }

  if (typeof body.scene !== "string") {
    return { ok: false, error: "invalid_field", field: "scene" };
  }
  const scene = cleanStr(body.scene);
  const sceneLen = codePointLength(scene);
  if (sceneLen < 10 || sceneLen > 1500) {
    return { ok: false, error: "invalid_field", field: "scene" };
  }

  if (typeof body.goal !== "string") {
    return { ok: false, error: "invalid_field", field: "goal" };
  }
  const goal = cleanStr(body.goal);
  const goalLen = codePointLength(goal);
  if (goalLen < 4 || goalLen > 800) {
    return { ok: false, error: "invalid_field", field: "goal" };
  }

  let tried = "";
  if (body.tried !== undefined && body.tried !== null) {
    if (typeof body.tried !== "string") {
      return { ok: false, error: "invalid_field", field: "tried" };
    }
    tried = cleanStr(body.tried);
    if (codePointLength(tried) > 800) {
      return { ok: false, error: "invalid_field", field: "tried" };
    }
  }

  let contact = "";
  if (body.contact !== undefined && body.contact !== null) {
    if (typeof body.contact !== "string") {
      return { ok: false, error: "invalid_field", field: "contact" };
    }
    contact = cleanStr(body.contact);
    if (codePointLength(contact) > 120) {
      return { ok: false, error: "invalid_field", field: "contact" };
    }
  }

  let lang = "zh";
  if (body.lang !== undefined && body.lang !== null && body.lang !== "") {
    if (body.lang === "zh" || body.lang === "en") {
      lang = body.lang;
    } else {
      return { ok: false, error: "invalid_field", field: "lang" };
    }
  }

  if (typeof body.platform !== "string") {
    return { ok: false, error: "invalid_platform", field: "platform" };
  }
  const platform = cleanStr(body.platform);
  if (!VALID_PLATFORMS.has(platform)) {
    return { ok: false, error: "invalid_platform", field: "platform" };
  }

  if (typeof body.platform_nickname !== "string") {
    return { ok: false, error: "invalid_platform_nickname", field: "platform_nickname" };
  }
  const platform_nickname = cleanStr(body.platform_nickname);
  const nickLen = codePointLength(platform_nickname);
  if (nickLen < 1 || nickLen > 60) {
    return { ok: false, error: "invalid_platform_nickname", field: "platform_nickname" };
  }

  if (body.comment_confirmed !== true) {
    return { ok: false, error: "comment_confirmed_required", field: "comment_confirmed" };
  }

  if (typeof body.anonymity !== "string") {
    return { ok: false, error: "invalid_anonymity", field: "anonymity" };
  }
  const anonymity = cleanStr(body.anonymity);
  if (!VALID_ANONYMITY.has(anonymity)) {
    return { ok: false, error: "invalid_anonymity", field: "anonymity" };
  }

  if (turnstileRequired && typeof body.cf_turnstile_token !== "string") {
    return { ok: false, error: "turnstile_required", field: "cf_turnstile_token" };
  }
  const token = typeof body.cf_turnstile_token === "string" ? cleanStr(body.cf_turnstile_token) : "";
  const tokenLen = codePointLength(token);
  if ((turnstileRequired && tokenLen < 1) || tokenLen > 2048) {
    return { ok: false, error: "turnstile_required", field: "cf_turnstile_token" };
  }

  return {
    ok: true,
    data: {
      platform,
      platform_nickname,
      comment_confirmed: true,
      wish,
      scene,
      goal,
      tried,
      contact,
      anonymity,
      consent: true,
      lang,
      cf_turnstile_token: token,
    },
  };
}

/**
 * Format a Date as Asia/Shanghai (UTC+8) compact date and ISO 8601 timestamp.
 * @param {Date} [date]
 * @returns {{ dateCompact: string, iso: string }}
 */
export function formatShanghaiTimestamp(date = new Date()) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  const y = shifted.getUTCFullYear();
  const m = pad(shifted.getUTCMonth() + 1);
  const d = pad(shifted.getUTCDate());
  const hh = pad(shifted.getUTCHours());
  const mm = pad(shifted.getUTCMinutes());
  const ss = pad(shifted.getUTCSeconds());
  return {
    dateCompact: `${y}${m}${d}`,
    iso: `${y}-${m}-${d}T${hh}:${mm}:${ss}+08:00`,
  };
}

/**
 * Generate a unique submission ID: `sub_YYYYMMDD_xxxxxx` (UTC+8 date + 6 hex chars).
 * @param {Date} [date]
 * @returns {string}
 */
export function generateSubId(date = new Date()) {
  const { dateCompact } = formatShanghaiTimestamp(date);
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `sub_${dateCompact}_${hex}`;
}
