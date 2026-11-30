// Tests for the stats and event endpoints and the shared guards. Run: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { foreignOrigin, sameSecret, tooMany } from "../api/_guard.mjs";

let redis = [];
globalThis.fetch = async (url, opts) => { redis.push(JSON.parse(opts.body)); return { ok: true, json: async () => [] }; };
process.env.KV_REST_API_URL = "https://redis.example"; process.env.KV_REST_API_TOKEN = "t";
const { default: e } = await import("../api/e.mjs");
const { default: stats } = await import("../api/stats.mjs");
let ip = 0;
const res = () => ({ code: 0, out: "", headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, send(b) { this.out = b; return this; }, end() { return this; } });
const req = (o) => ({ method: "POST", headers: { "x-forwarded-for": `10.1.0.${++ip % 250}`, ...(o.headers || {}) }, ...o });

test("origins: ours and previews allowed, other sites refused", () => {
  const f = (origin) => foreignOrigin({ headers: { origin } });
  assert.equal(f(undefined), false);
  assert.equal(f("https://headsgone.app"), false);
  assert.equal(f("https://heads-gone-git-main-heads-gone.vercel.app"), false);
  assert.equal(f("http://localhost:3000"), false);
  assert.equal(f("https://evil.example"), true);
  assert.equal(f("https://headsgone.app.evil.example"), true);
  assert.equal(f("https://evil-heads-gone-x.vercel.app"), true);
  assert.equal(f("garbage"), true);
});
test("secret compare", () => {
  assert.equal(sameSecret("abc", "abc"), true);
  assert.equal(sameSecret("abd", "abc"), false);
  assert.equal(sameSecret(undefined, "abc"), false);
  assert.equal(sameSecret("", "abc"), false);
});
test("rate limit is per caller and per endpoint", () => {
  const r = { headers: { "x-forwarded-for": "9.9.9.9" } };
  for (let i = 0; i < 5; i++) assert.equal(tooMany(r, "x", 5), false);
  assert.equal(tooMany(r, "x", 5), true);
  assert.equal(tooMany(r, "y", 5), false);
  assert.equal(tooMany({ headers: { "x-forwarded-for": "8.8.8.8" } }, "x", 5), false);
});

test("events: counts a good one", async () => {
  redis = [];
  const r = res(); await e(req({ body: JSON.stringify({ e: "turn", p: "magpies" }) }), r);
  assert.equal(r.code, 204); assert.equal(redis.length, 1);
  assert.deepEqual(redis[0][0].slice(0, 3).concat(redis[0][0][3]), ["HINCRBY", redis[0][0][1], "magpies", 1]);
});
test("events: junk, other sites and floods are dropped", async () => {
  redis = [];
  for (const body of [{ e: "hack", p: "" }, { e: "turn", p: "<script>" }, { e: "turn", p: "x".repeat(41) }, { e: "error", p: "x".repeat(201) }]) {
    const r = res(); await e(req({ body }), r); assert.equal(r.code, 400);
  }
  const r = res(); await e(req({ body: { e: "turn", p: "a" }, headers: { origin: "https://evil.example" } }), r);
  assert.equal(r.code, 204);
  assert.equal(redis.length, 0);
  for (let i = 0; i < 70; i++) await e(req({ body: { e: "turn", p: "a" }, headers: { "x-forwarded-for": "7.7.7.7" } }), res());
  assert.equal(redis.length, 60);
});
test("events: error text can't mint endless distinct entries", async () => {
  redis = [];
  await e(req({ body: { e: "error", p: "boom 123 @index.html:456 ‮" } }), res());
  assert.equal(redis[0][0][2], "boom # @index.html:# ?");
});

test("stats: hidden without the key, refuses weak keys, escapes data", async () => {
  process.env.STATS_KEY = "short";
  let r = res(); await stats(req({ method: "GET", query: { key: "short" } }), r); assert.equal(r.code, 404, "weak key refused");
  process.env.STATS_KEY = "a-long-random-stats-key-123456";
  r = res(); await stats(req({ method: "GET", query: { key: "wrong" } }), r); assert.equal(r.code, 404);
  r = res(); await stats(req({ method: "GET", query: {} }), r); assert.equal(r.code, 404);
  globalThis.fetch = async () => ({ json: async () => [{ result: ["<img src=x onerror=alert(1)>", "3"] }] });
  r = res(); await stats(req({ method: "GET", query: { key: process.env.STATS_KEY, days: "1" } }), r);
  assert.equal(r.code, 0); // 200 by default
  assert.ok(!r.out.includes("<img src=x"), "error text escaped");
  assert.equal(r.headers["Referrer-Policy"], "no-referrer");
});
test("stats: brute force is slowed", async () => {
  let last;
  for (let i = 0; i < 12; i++) { last = res(); await stats(req({ method: "GET", query: { key: "guess" + i }, headers: { "x-forwarded-for": "6.6.6.6" } }), last); }
  assert.equal(last.code, 429);
});
