// Checks a Google Play purchase and acknowledges it. Play refunds any purchase that isn't
// acknowledged within three days, so the app calls this after every buy and on every launch.
// Needs one env var in Vercel: GOOGLE_SERVICE_ACCOUNT, the whole JSON key of a Google Cloud
// service account invited in Play Console with "View financial data" and
// "Manage orders and subscriptions". Nothing about the player is stored.
import { createSign } from "node:crypto";

const PACKAGE = "app.headsgone";
const ITEM = /^(pack_[a-z0-9_-]{1,40}|all_clubs)$/;
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/products`;

// Google's tokens are long strings of letters, digits, dots, dashes and underscores.
const TOKEN = /^[A-Za-z0-9][A-Za-z0-9._-]{19,499}$/;

let cached = null; // { token, expires }

// A light brake on anyone hammering this endpoint (it spends our Google API quota). Counts per
// caller per minute, in memory only, so nothing is stored; each server instance counts separately.
const LIMIT = 120, hits = new Map();
function tooMany(req) {
  const who = String(req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const minute = Math.floor(Date.now() / 60000);
  if (hits.size > 5000) hits.clear();
  const k = minute + "|" + who, n = (hits.get(k) || 0) + 1;
  hits.set(k, n);
  for (const key of hits.keys()) if (!key.startsWith(minute + "|")) hits.delete(key);
  return n > LIMIT;
}
const b64url = (s) => Buffer.from(s).toString("base64url");

async function accessToken() {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const key = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: key.client_email, scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(key.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${sig}` }),
  });
  if (!r.ok) throw new Error("token " + r.status);
  const j = await r.json();
  cached = { token: j.access_token, expires: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const itemId = String(body?.itemId ?? ""), token = String(body?.purchaseToken ?? "");
  if (!ITEM.test(itemId) || !TOKEN.test(token)) return res.status(400).json({ ok: false, error: "bad request" });
  if (tooMany(req)) return res.status(429).json({ ok: false, error: "slow down" });
  if (!process.env.GOOGLE_SERVICE_ACCOUNT) return res.status(503).json({ ok: false, error: "not configured" });

  try {
    const auth = { Authorization: `Bearer ${await accessToken()}` };
    const url = `${API}/${encodeURIComponent(itemId)}/tokens/${encodeURIComponent(token)}`;
    const r = await fetch(url, { headers: auth });
    if (r.status === 400 || r.status === 404 || r.status === 410) return res.status(200).json({ ok: false, state: "invalid" });
    if (!r.ok) throw new Error("get " + r.status);
    const p = await r.json();
    // A real token for a different (cheaper) product doesn't count for this one.
    if (p.productId && p.productId !== itemId) return res.status(200).json({ ok: false, state: "invalid" });
    // purchaseState: 0 purchased, 1 cancelled, 2 pending (e.g. paying cash at a shop).
    if (p.purchaseState === 2) return res.status(200).json({ ok: false, state: "pending" });
    if (p.purchaseState !== 0) return res.status(200).json({ ok: false, state: "cancelled" });
    if (p.acknowledgementState === 0) {
      const a = await fetch(`${url}:acknowledge`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: "{}" });
      if (!a.ok) throw new Error("ack " + a.status);
    }
    return res.status(200).json({ ok: true, state: "purchased" });
  } catch (e) {
    console.error("verify failed", e?.message);
    return res.status(502).json({ ok: false, error: "upstream" });
  }
}
