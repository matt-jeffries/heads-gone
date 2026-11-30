// Shared protections for the API functions. Files starting with "_" aren't endpoints on Vercel.
import { timingSafeEqual, createHash } from "node:crypto";

// Per-caller counter per minute, held in memory only (never stored or logged), so one caller
// can't run up our Upstash or Google quotas. Each server instance counts on its own.
const buckets = new Map();
export function tooMany(req, name, limit) {
  const who = String(req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const minute = Math.floor(Date.now() / 60000);
  if (buckets.size > 10000) buckets.clear();
  const k = `${minute}|${name}|${who}`, n = (buckets.get(k) || 0) + 1;
  buckets.set(k, n);
  if (n === 1) for (const key of buckets.keys()) if (!key.startsWith(minute + "|")) buckets.delete(key);
  return n > limit;
}

// Browsers always say where a POST comes from. Refuse other websites; allow our own site,
// Vercel previews of it, local testing, and callers that send no Origin (e.g. sendBeacon in
// some browsers). This stops other sites using visitors' browsers against us; it can't stop scripts.
export function foreignOrigin(req) {
  const o = req.headers?.origin;
  if (!o || o === "null") return false;
  try {
    const h = new URL(o).hostname;
    return !(h === "headsgone.app" || h === "www.headsgone.app" || h === "localhost" || /^heads-gone-[a-z0-9-]+\.vercel\.app$/.test(h));
  } catch { return true; }
}

// Compares secrets without leaking how much of the guess was right through timing.
export function sameSecret(given, want) {
  const a = createHash("sha256").update(String(given ?? "")).digest();
  const b = createHash("sha256").update(String(want ?? "")).digest();
  return timingSafeEqual(a, b);
}
