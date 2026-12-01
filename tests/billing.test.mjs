// Browser tests for buying packs, with Google Play faked (tests/fake-play.js) and our
// /api/verify server faked per test. Run: node --test tests/*.test.mjs   (needs Playwright + Chromium)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIVE = "https://headsgone.app";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png" };
// The site's real security headers (CSP etc.), so the tests fail if they ever block the game.
const SITE_HEADERS = Object.fromEntries(JSON.parse(await readFile(path.join(ROOT, "vercel.json"), "utf8"))
  .headers.find((h) => h.source === "/(.*)").headers.map((h) => [h.key, h.value]));
const CATALOG = { pack_magpies: "0.99", all_clubs: "4.99" };   // pack_chelsea etc. deliberately not on sale

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

// Opens the game. app: true pretends to be the Android app (Play referrer + fake Play).
// storage: localStorage to start with. verify: what our server answers ("ok", "pending",
// "invalid", "cancelled", "down"), or a function (body) => one of those.
async function launch({ app = true, play = {}, storage = {}, verify = "ok", origin = LIVE, url = "/", noPlay = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 }, serviceWorkers: "block" });
  const st = { verify, calls: [], ctx };
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === "/api/e") return route.fulfill({ status: 204 });
    if (u.pathname === "/api/verify") {
      const body = JSON.parse(route.request().postData());
      st.calls.push(body);
      const v = typeof st.verify === "function" ? st.verify(body) : st.verify;
      if (v === "down") return route.fulfill({ status: 502, contentType: "application/json", body: '{"ok":false,"error":"upstream"}' });
      return route.fulfill({ status: 200, contentType: "application/json",
        body: JSON.stringify(v === "ok" ? { ok: true, state: "purchased" } : { ok: false, state: v }) });
    }
    if (u.origin !== origin) return route.abort();
    const file = path.join(ROOT, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    try { route.fulfill({ status: 200, headers: SITE_HEADERS, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); }
    catch { route.fulfill({ status: 404 }); }
  });
  await addPage(st, { app, play, storage, noPlay });
  await st.page.goto(origin + url);
  await settle(st);
  return st;
}
async function addPage(st, { app, play = {}, storage, noPlay }) {
  const page = st.page = await st.ctx.newPage();
  st.errors = [];
  page.on("pageerror", (e) => st.errors.push(e.message));
  page.on("console", (m) => { if (/Content Security Policy|Permissions policy/i.test(m.text())) st.errors.push(m.text()); });
  if (app) {
    await page.addInitScript(() => Object.defineProperty(Document.prototype, "referrer", { get: () => "android-app://app.headsgone/" }));
    if (!noPlay) await page.addInitScript({ path: path.join(ROOT, "tests/fake-play.js") });
  }
  await page.addInitScript(([s, p, catalog]) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      sessionStorage.setItem("headsgone:played", "1");   // past the website homepage (tests/landing.test.mjs covers it)
      localStorage.setItem("whoareya:myclub", JSON.stringify("none"));
      for (const [k, v] of Object.entries(s)) localStorage.setItem("whoareya:" + k, JSON.stringify(v));
    }
    if (window.__play) Object.assign(window.__play, { catalog }, p);
  }, [storage, play, CATALOG]);
}
// "Relaunch": a fresh page on the same storage, with Play's state carried over unless replaced.
async function relaunch(st, play = {}) {
  const prev = await st.page.evaluate(() => window.__play && { purchases: window.__play.purchases, n: window.__play.n }).catch(() => ({}));
  await st.page.close();
  await addPage(st, { app: true, play: { ...prev, ...play }, storage: {} });
  await st.page.goto(LIVE + "/");
  await settle(st);
}
const settle = (st, ms = 400) => st.page.waitForTimeout(ms);
const owned = (st) => st.page.evaluate(() => JSON.parse(localStorage.getItem("whoareya:owned") || "[]"));
const playState = (st, k) => st.page.evaluate((k) => window.__play[k], k);
const setPlay = (st, o) => st.page.evaluate((o) => Object.assign(window.__play, o), o);
const toast = (st) => st.page.textContent("#toast");
const screen = (st) => st.page.evaluate(() => [...document.querySelectorAll(".screen")].find((s) => !s.hidden)?.id);
async function openPack(st, nick) { await st.page.locator("#home button", { hasText: nick }).first().click(); await settle(st, 150); }
const packLabel = async (st, nick) => (await st.page.locator("#home button", { hasText: nick }).first().textContent()).trim();
async function done(st) { assert.deepEqual(st.errors, []); await st.ctx.close(); }

test("buy one pack: unlocks, verified once, payment sheet told success", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  assert.equal(await screen(st), "buy");
  assert.match(await st.page.textContent("#buy-one"), /£0\.99/);
  assert.equal(await st.page.isVisible("#buy-code"), false, "no discount code box in the app");
  assert.equal(await st.page.isVisible("#buy-restore"), true);
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), ["magpies"]);
  assert.deepEqual(await playState(st, "completes"), ["success"]);
  assert.equal(st.calls.length, 1);
  assert.equal(st.calls[0].itemId, "pack_magpies");
  assert.equal(await screen(st), "pack");
  await done(st);
});

test("double tap on Buy opens only one payment sheet", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one");
  await st.page.click("#buy-one", { force: true }).catch(() => {});
  await settle(st, 600);
  assert.equal(await playState(st, "shown"), 1);
  assert.deepEqual(await owned(st), ["magpies"]);
  await done(st);
});

test("cancelling the sheet changes nothing and shows no error", async () => {
  const st = await launch({ play: { next: "cancel" } });
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), []);
  assert.equal(await screen(st), "buy");
  assert.equal(await st.page.isHidden("#toast"), true);
  assert.equal(await st.page.isEnabled("#buy-one"), true, "Buy works again");
  await done(st);
});

test("Google says 'already owned': we sync and unlock", async () => {
  const st = await launch({ play: { listFail: true } });   // startup restore failed
  await setPlay(st, { listFail: false, next: "owned", purchases: [{ itemId: "pack_magpies", purchaseToken: "tok-elsewhere-123456789" }] });
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), ["magpies"]);
  assert.match(await toast(st), /already own/);
  await done(st);
});

test("a real failure says so and unlocks nothing", async () => {
  const st = await launch({ play: { next: "error" } });
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), []);
  assert.match(await toast(st), /couldn't finish.*OperationError/, "the reason is shown, so a tester can report it");
  await done(st);
});

test("pending payment: locked until Google confirms, then unlocks on next launch", async () => {
  const st = await launch({ play: { next: "pending" }, verify: "pending" });
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), []);
  assert.match(await toast(st), /pending/i);
  // The money arrives: Play now lists it, the server says purchased.
  const pending = await playState(st, "pending");
  st.verify = "ok";
  await relaunch(st, { purchases: [pending] });
  assert.deepEqual(await owned(st), ["magpies"]);
  await done(st);
});

test("refund: pack locks again on next launch", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), ["magpies"]);
  st.verify = "cancelled";                         // Google: refunded
  await relaunch(st, { purchases: [] });            // and no longer listed
  assert.deepEqual(await owned(st), []);
  assert.match(await packLabel(st, "The Magpies"), /£0\.99/);
  await done(st);
});

test("network blip on launch never takes a pack away", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  st.verify = "down";
  await st.page.evaluate(() => { const k = "whoareya:purchases", p = JSON.parse(localStorage[k]); p.pack_magpies.checked = 0; localStorage[k] = JSON.stringify(p); });
  await relaunch(st, { purchases: [] });
  assert.deepEqual(await owned(st), ["magpies"]);
  await relaunch(st, { listFail: true });           // Play itself can't be reached
  assert.deepEqual(await owned(st), ["magpies"]);
  await done(st);
});

test("our server down during a purchase: unlocks now, re-checks next launch", async () => {
  const st = await launch({ verify: "down" });
  await openPack(st, "The Magpies");
  await st.page.click("#buy-one"); await settle(st);
  assert.deepEqual(await owned(st), ["magpies"]);
  st.verify = "ok"; st.calls.length = 0;
  await relaunch(st);
  assert.equal(st.calls.length, 1, "retried the acknowledgement");
  st.calls.length = 0;
  await relaunch(st);
  assert.equal(st.calls.length, 0, "and not again the same day");
  await done(st);
});

test("restore after reinstall", async () => {
  const st = await launch({ play: { purchases: [{ itemId: "all_clubs", purchaseToken: "tok-all-123456789" }] } });
  assert.deepEqual(await owned(st), ["allclubs"]);
  assert.match(await packLabel(st, "The Magpies"), /players$/);
  await done(st);
});

test("Restore purchases button with nothing to restore", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  await st.page.click("#buy-restore"); await settle(st);
  assert.match(await toast(st), /Nothing new/);
  await done(st);
});

test("All packs bundle: one purchase opens every paid pack, club or not", async () => {
  const st = await launch();
  await openPack(st, "The Magpies");
  assert.match(await st.page.textContent("#buy-all"), /^All packs · £4\.99$/);
  await st.page.click("#buy-all"); await settle(st);
  assert.deepEqual(await owned(st), ["allclubs"]);
  await relaunch(st);
  const locked = await st.page.locator("#home button.sticker.locked").allTextContents();
  assert.ok(await st.page.locator("#home button.sticker").count() > 15, "home shows packs");
  assert.deepEqual(locked, [], "nothing left locked");
  await done(st);
});

test("pack not set up in Play Console can't be bought", async () => {
  const st = await launch();
  await openPack(st, "The Blues");
  assert.equal(await st.page.textContent("#buy-one"), "This pack isn't on sale yet");
  assert.equal(await st.page.isDisabled("#buy-one"), true);
  await done(st);
});

test("in the app while Google Play is still connecting: nothing to tap, no code box", async () => {
  const st = await launch({ play: { initDelay: 1500 } });
  await openPack(st, "The Magpies");
  assert.match(await st.page.textContent("#buy-one"), /Connecting/);
  assert.equal(await st.page.isDisabled("#buy-one"), true);
  assert.equal(await st.page.isVisible("#buy-code"), false);
  await settle(st, 1600);
  assert.match(await st.page.textContent("#buy-one"), /£0\.99/);
  assert.equal(await st.page.isEnabled("#buy-one"), true);
  await done(st);
});

test("in the app without Google Play billing: no code box, clear message", async () => {
  const st = await launch({ noPlay: true });
  await openPack(st, "The Magpies");
  assert.match(await st.page.textContent("#buy-one"), /isn't available/);
  assert.equal(await st.page.isVisible("#buy-code"), false);
  await done(st);
});

test("website: code box works there, but code unlocks don't carry into the app", async () => {
  const web = await launch({ app: false });
  await openPack(web, "The Magpies");
  assert.equal(await web.page.isVisible("#buy-code"), true);
  await web.page.click("#buy-one");
  assert.match(await toast(web), /aren't switched on/);
  await web.page.fill("#code-input", "nope"); await web.page.click("#buy-code button");
  assert.match(await toast(web), /doesn't work/);
  await web.page.fill("#code-input", "WhoAreYa"); await web.page.click("#buy-code button"); await settle(web);
  assert.equal(await screen(web), "pack");
  await web.page.goto(LIVE + "/"); await settle(web);
  assert.match(await packLabel(web, "The Magpies"), /players$/);
  // Same phone, same storage, now opened as the app.
  await relaunch(web);
  assert.match(await packLabel(web, "The Magpies"), /£0\.99/);
  await done(web);
});

test("older installs that used the code keep it on the website", async () => {
  const st = await launch({ app: false, storage: { owned: ["all"] } });
  assert.match(await packLabel(st, "The Magpies"), /players$/);
  assert.deepEqual(await owned(st), []);
  assert.equal(await st.page.evaluate(() => localStorage.getItem("whoareya:coded")), "true");
  await done(st);
});

test("?unlock is ignored on the live site but works on previews", async () => {
  const live = await launch({ app: false, url: "/?unlock" });
  assert.match(await packLabel(live, "The Magpies"), /£0\.99/);
  await done(live);
  const preview = await launch({ app: false, origin: "https://preview.example", url: "/?unlock" });
  assert.match(await packLabel(preview, "The Magpies"), /players$/);
  await done(preview);
});

test("security headers don't break a full game", async () => {
  const st = await launch({ app: false });
  await st.page.locator("#home button", { hasText: "Mixed Bag" }).first().click(); await settle(st, 200);
  await st.page.click("#pack-play"); await settle(st, 300);
  await st.page.evaluate(() => { const g = document.getElementById("go"); g.hidden = false; g.click(); });
  await settle(st, 4500);   // countdown
  assert.equal(await screen(st), "play");
  assert.ok((await st.page.textContent("#card-name")).trim().length > 1, "a player's name is showing");
  await done(st);
});

test("security headers don't break the full-time animation", async () => {
  const st = await launch({ app: false, url: "/#fulltime" });
  await settle(st, 2500);
  assert.equal(await screen(st), "demo");
  await done(st);
});

test("clubs that share a nickname are told apart in the game", async () => {
  const st = await launch({ app: false, storage: { owned: ["magpies", "nottscounty"] } });
  const stickers = await st.page.locator("#home button.sticker", { hasText: "The Magpies" }).allTextContents();
  assert.ok(stickers.some((t) => /Newcastle/i.test(t)) && stickers.some((t) => /Nottingham/i.test(t)), stickers.join(" / "));
  await st.page.locator("#home button.sticker", { hasText: "Nottingham" }).first().click(); await settle(st, 200);
  assert.equal(await st.page.textContent("#pack-no"), "Nottingham");
  await st.page.click("#pack-play"); await settle(st, 300);
  assert.equal(await st.page.textContent("#ready-meta"), "The Magpies (Nottingham)");
  await done(st);
});
