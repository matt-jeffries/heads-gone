// Anonymous event counter. Stores daily totals only: "date:event" -> {pack id: count}.
// Nothing about the sender (IP, device, id) is kept: the IP is only counted in memory for a
// minute to stop flooding (see _guard.mjs).
// Storage: Upstash Redis connected through the Vercel dashboard (Storage tab), which sets the env vars below.
import { tooMany, foreignOrigin } from "./_guard.mjs";

const EVENTS = new Set(["open", "turn", "finish", "buy_view", "purchase", "code", "myclub", "error"]);
const ID = /^[a-z0-9_-]{0,40}$/;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  // A real player sends a handful of events a minute; more is someone filling our database.
  if (foreignOrigin(req) || tooMany(req, "e", 60)) return res.status(204).end();
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const e = body?.e;
  let p = String(body?.p ?? "");
  // Error text: keep it printable and fold numbers together, so it can't be used to create
  // endless distinct entries (each one costs storage).
  if (e === "error") p = p.replace(/[^\x20-\x7e]/g, "?").replace(/\d+/g, "#");
  if (!EVENTS.has(e) || (e === "error" ? p.length > 200 : !ID.test(p))) return res.status(400).end();
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return res.status(204).end();
  const key = `hg:${new Date().toISOString().slice(0, 10)}:${e}`;
  try {
    await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["HINCRBY", key, p || "-", 1], ["EXPIRE", key, 60 * 60 * 24 * 400]]),
    });
  } catch {}
  res.status(204).end();
}
