// Tests for api/verify.mjs with Google's API faked. Run: node --test tests/*.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KEY = JSON.stringify({ client_email: "test@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) });
const TOKEN = "abcdefghijklmnopqrstuvwxyz.ABC-123_456";

let google, calls, ip = 0;
globalThis.fetch = async (url, opts = {}) => {
  calls.push(`${opts.method || "GET"} ${url}`);
  if (url.includes("oauth2.googleapis.com")) return { ok: true, status: 200, json: async () => ({ access_token: "at", expires_in: 3600 }) };
  if (url.endsWith(":acknowledge")) return { ok: google.ackStatus === 200, status: google.ackStatus };
  return { ok: google.status === 200, status: google.status, json: async () => google.body };
};
const { default: handler } = await import("../api/verify.mjs");

async function call(body, { method = "POST", from } = {}) {
  const res = { code: 0, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
  await handler({ method, body, headers: { "x-forwarded-for": from || `10.0.0.${++ip % 250}` } }, res);
  return res;
}
beforeEach(() => {
  process.env.GOOGLE_SERVICE_ACCOUNT = KEY;
  google = { status: 200, ackStatus: 200, body: { purchaseState: 0, acknowledgementState: 0, productId: "pack_magpies" } };
  calls = [];
});

test("acknowledges a new purchase", async () => {
  const r = await call({ itemId: "pack_magpies", purchaseToken: TOKEN });
  assert.deepEqual([r.code, r.body], [200, { ok: true, state: "purchased" }]);
  assert.ok(calls.some((c) => c.startsWith("POST") && c.endsWith(`/products/pack_magpies/tokens/${TOKEN}:acknowledge`)));
});
test("doesn't acknowledge twice", async () => {
  google.body.acknowledgementState = 1;
  const r = await call({ itemId: "pack_magpies", purchaseToken: TOKEN });
  assert.equal(r.body.ok, true);
  assert.ok(!calls.some((c) => c.endsWith(":acknowledge")));
});
test("accepts a JSON string body (sendBeacon / text)", async () => {
  const r = await call(JSON.stringify({ itemId: "pack_magpies", purchaseToken: TOKEN }));
  assert.equal(r.body.ok, true);
});
test("pending payment is not unlocked or acknowledged", async () => {
  google.body.purchaseState = 2;
  const r = await call({ itemId: "pack_magpies", purchaseToken: TOKEN });
  assert.deepEqual(r.body, { ok: false, state: "pending" });
  assert.ok(!calls.some((c) => c.endsWith(":acknowledge")));
});
test("refunded or cancelled purchase is refused", async () => {
  google.body.purchaseState = 1;
  assert.deepEqual((await call({ itemId: "pack_magpies", purchaseToken: TOKEN })).body, { ok: false, state: "cancelled" });
});
test("forged token: Google says not found", async () => {
  for (const status of [400, 404, 410]) {
    google.status = status;
    assert.deepEqual((await call({ itemId: "pack_magpies", purchaseToken: TOKEN })).body, { ok: false, state: "invalid" });
  }
});
test("real token for a different product is refused", async () => {
  google.body.productId = "pack_blackcats";
  assert.deepEqual((await call({ itemId: "pack_magpies", purchaseToken: TOKEN })).body, { ok: false, state: "invalid" });
});
test("Google down or our key rejected: 502, nothing claimed", async () => {
  google.status = 403;
  const r = await call({ itemId: "pack_magpies", purchaseToken: TOKEN });
  assert.equal(r.code, 502); assert.equal(r.body.ok, false);
  assert.ok(!JSON.stringify(r.body).includes("private"));
});
test("acknowledge failing is not reported as success", async () => {
  google.ackStatus = 500;
  assert.equal((await call({ itemId: "pack_magpies", purchaseToken: TOKEN })).code, 502);
});
test("not configured: 503", async () => {
  delete process.env.GOOGLE_SERVICE_ACCOUNT;
  assert.equal((await call({ itemId: "pack_magpies", purchaseToken: TOKEN })).code, 503);
});
test("rejects junk before calling Google", async () => {
  const bad = [
    null, "not json", {}, { itemId: "pack_magpies" },
    { itemId: "all", purchaseToken: TOKEN }, { itemId: "PACK_X", purchaseToken: TOKEN },
    { itemId: "pack_magpies/../../edits", purchaseToken: TOKEN },
    { itemId: "pack_magpies", purchaseToken: "short" },
    { itemId: "pack_magpies", purchaseToken: "../../../../edits/xxxxxxxxxxxxxxxxxxx" },
    { itemId: "pack_magpies", purchaseToken: "...................." },
    { itemId: "pack_magpies", purchaseToken: TOKEN + "?x=1" },
    { itemId: "pack_magpies", purchaseToken: TOKEN + ":acknowledge" },
    { itemId: "pack_magpies", purchaseToken: "a".repeat(600) },
    { itemId: ["pack_magpies"], purchaseToken: [TOKEN, TOKEN] },
  ];
  for (const body of bad) assert.equal((await call(body)).code, 400, JSON.stringify(body));
  assert.equal(calls.length, 0);
});
test("only POST", async () => {
  assert.equal((await call({}, { method: "GET" })).code, 405);
});
test("rate limits one caller", async () => {
  let last;
  for (let i = 0; i < 125; i++) last = await call({ itemId: "pack_magpies", purchaseToken: TOKEN }, { from: "1.2.3.4" });
  assert.equal(last.code, 429);
  assert.equal((await call({ itemId: "pack_magpies", purchaseToken: TOKEN }, { from: "5.6.7.8" })).code, 200);
});
