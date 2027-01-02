/**
 * Pure Web-standard MIME builder for structured plain-text UTF-8 emails.
 * Works identically in Cloudflare Workers and Node.js (no Buffer dependency).
 */

const textEncoder = new TextEncoder();

export const PLATFORM_LABELS_ZH = {
  xiaohongshu: "小红书",
  wechat: "微信公众号",
  twitter: "Twitter",
  linkedin: "领英",
};

export const ANONYMITY_LABELS_ZH = {
  nickname: "用我的昵称展示",
  anonymous: "匿名展示",
};

/**
 * Encode a UTF-8 string into standard Base64.
 * @param {string} str
 * @returns {string}
 */
export function utf8ToBase64(str) {
  const bytes = textEncoder.encode(str);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Wrap a Base64 string at `lineLen` characters using CRLF (`\r\n`).
 * @param {string} b64
 * @param {number} [lineLen]
 * @returns {string}
 */
export function wrapBase64(b64, lineLen = 76) {
  const lines = [];
  for (let i = 0; i < b64.length; i += lineLen) {
    lines.push(b64.slice(i, i + lineLen));
  }
  return lines.join("\r\n");
}

/**
 * Encode a header value (such as Subject) as a single RFC 2047 UTF-8 Base64 encoded-word.
 * Strips CR/LF first to prevent header injection.
 * @param {string} str
 * @returns {string}
 */
export function encodeRfc2047Header(str) {
  const singleLine = String(str).replace(/[\r\n]+/g, " ").trim();
  return `=?UTF-8?B?${utf8ToBase64(singleLine)}?=`;
}

/**
 * Build the structured single-line email subject:
 * `[Super AI许愿] <wish first 30 code points without newlines> | <sub_id>`
 * @param {string} wish
 * @param {string} subId
 * @returns {string}
 */
export function buildEmailSubject(wish, subId) {
  const flatWish = String(wish).replace(/[\r\n]+/g, " ").trim();
  const shortWish = [...flatWish].slice(0, 30).join("");
  return `[Super AI许愿] ${shortWish} | ${subId}`;
}

/**
 * Build the structured plain-text email body for easy Muse parsing.
 * When `deadLetters` is non-empty, inserts an alert line at the very top.
 * @param {object} record
 * @param {Array<{ sub_id: string }>} [deadLetters]
 * @returns {string}
 */
export function buildEmailBody(record, deadLetters = []) {
  const p = record.payload || {};
  const lines = [];

  if (deadLetters.length > 0) {
    const ids = deadLetters.map((item) => item.sub_id).join(", ");
    lines.push(`[告警] KV 中有 ${deadLetters.length} 条积压许愿待捞取（${ids}）`);
    lines.push("");
  }

  const platformRaw = p.platform || "";
  const hasPlatformLabel = Object.prototype.hasOwnProperty.call(PLATFORM_LABELS_ZH, platformRaw);
  const platformLabel = hasPlatformLabel ? PLATFORM_LABELS_ZH[platformRaw] : "";
  const anonymityRaw = p.anonymity || "";
  const anonymityZh = ANONYMITY_LABELS_ZH[anonymityRaw] || anonymityRaw;

  lines.push(`sub_id: ${record.sub_id}`);
  lines.push(`submitted_at: ${record.submitted_at}`);
  lines.push(`lang: ${p.lang || "zh"}`);
  lines.push(`platform: ${platformRaw}${platformLabel ? ` (${platformLabel})` : ""}`);
  lines.push(`platform_nickname: ${p.platform_nickname || ""}`);
  lines.push(`comment_confirmed: ${p.comment_confirmed === true ? "true" : "false"}`);
  lines.push(`anonymity: ${anonymityRaw}${anonymityZh && anonymityZh !== anonymityRaw ? ` (${anonymityZh})` : ""}`);
  lines.push(`consent: ${p.consent === true ? "true" : "false"}`);
  lines.push(`has_contact: ${p.contact ? "yes" : "no"}`);
  lines.push("");
  lines.push("--- [wish] ---");
  lines.push(p.wish || "");
  lines.push("");
  lines.push("--- [scene] ---");
  lines.push(p.scene || "");
  lines.push("");
  lines.push("--- [goal] ---");
  lines.push(p.goal || "");
  lines.push("");
  lines.push("--- [tried] ---");
  lines.push(p.tried ? p.tried : "(未填)");
  lines.push("");
  lines.push("--- [contact] ---");
  lines.push(p.contact ? p.contact : "(未填)");

  return lines.join("\r\n");
}

/**
 * Sanitize an email address header value to prevent CRLF injection.
 * @param {string} addr
 * @returns {string}
 */
function sanitizeHeaderAddr(addr) {
  return String(addr).replace(/[\r\n]+/g, "").trim();
}

/**
 * Extract domain portion from an email address for Message-ID generation.
 * @param {string} addr
 * @returns {string}
 */
function extractDomain(addr) {
  const at = addr.lastIndexOf("@");
  return at !== -1 ? addr.slice(at + 1).replace(/[^a-zA-Z0-9.-]/g, "") : "yygdao.com";
}

/**
 * Construct a complete RFC 5322 / MIME UTF-8 Base64 plain-text message string.
 * @param {{ from: string, to: string, subject: string, body: string, subId: string, date?: Date }} params
 * @returns {string}
 */
export function buildRawMime({ from, to, subject, body, subId, date = new Date() }) {
  const cleanFrom = sanitizeHeaderAddr(from);
  const cleanTo = sanitizeHeaderAddr(to);
  const domain = extractDomain(cleanFrom) || "yygdao.com";
  const safeSubId = String(subId).replace(/[^a-zA-Z0-9_-]/g, "");
  const messageId = `<${safeSubId}.${date.getTime()}@${domain}>`;
  const encodedSubject = encodeRfc2047Header(subject);
  const encodedBody = wrapBase64(utf8ToBase64(body), 76);

  return [
    `From: ${cleanFrom}`,
    `To: ${cleanTo}`,
    `Subject: ${encodedSubject}`,
    `Date: ${date.toUTCString()}`,
    `Message-ID: ${messageId}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    encodedBody,
    "",
  ].join("\r\n");
}
