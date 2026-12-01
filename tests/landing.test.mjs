// Browser tests for the website homepage (#landing in index.html): shown to people who open
// headsgone.app in a browser, never in the Android app or an installed copy.
// Run: node --test tests/*.test.mjs   (needs Playwright + Chromium)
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
const SITE_HEADERS = Object.fromEntries(JSON.parse(await readFile(path.join(ROOT, "vercel.json"), "utf8"))
  .headers.find((h) => h.source === "/(.*)").headers.map((h) => [h.key, h.value]));

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

// app: pretend to be the Android app (Play's referrer). installed: pretend to be an installed
// copy (display-mode standalone). viewport: page size.
async function open({ url = "/", app = false, installed = false, viewport = { width: 390, height: 844 } } = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: "block" });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.startsWith("/api/")) return route.fulfill({ status: 204 });
    if (u.origin !== LIVE) return route.abort();
    const file = path.join(ROOT, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    try { route.fulfill({ status: 200, headers: SITE_HEADERS, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); }
    catch { route.fulfill({ status: 404 }); }
  });
  const page = await ctx.newPage();
  const st = { ctx, page, errors: [] };
  page.on("pageerror", (e) => st.errors.push(e.message));
  page.on("console", (m) => { if (/Content Security Policy|Permissions policy/i.test(m.text())) st.errors.push(m.text()); });
  if (app) await page.addInitScript(() => Object.defineProperty(Document.prototype, "referrer", { get: () => "android-app://app.headsgone/" }));
  if (installed) await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode: standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : real(q));
  });
  await page.goto(LIVE + url);
  await page.waitForTimeout(400);
  return st;
}
// What the visitor sees: the homepage, and/or which game screen (a first visit to the game
// starts on "Pick your club").
const state = (st) => st.page.evaluate(() => {
  const vis = (el) => !!el && !el.hidden && getComputedStyle(el).visibility !== "hidden" && el.getBoundingClientRect().height > 0;
  return { landing: vis(document.getElementById("landing")), game: [...document.querySelectorAll(".screen")].find(vis)?.id || null };
});

test("browser visit: the homepage shows first, with the game hidden beneath it", async () => {
  const st = await open();
  assert.deepEqual(await state(st), { landing: true, game: null });
  const p = st.page;
  assert.equal(await p.getAttribute("#landing-store", "href"), "https://play.google.com/store/apps/details?id=app.headsgone");
  assert.equal(await p.getAttribute("#landing-store", "rel"), "noopener");
  assert.match(await p.textContent("#landing"), /Play in browser/i);
  // The game's own controls are out of reach (and out of the accessibility tree) behind it.
  assert.equal(await p.locator("#open-settings").isVisible(), false);
  assert.deepEqual(st.errors, []);
  await st.ctx.close();
});

test("browser visit: nothing spills sideways on a phone or a desktop", async () => {
  for (const viewport of [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const st = await open({ viewport });
    const w = await st.page.evaluate(() => [document.getElementById("landing").scrollWidth, innerWidth]);
    assert.ok(w[0] <= w[1], `landing is ${w[0]}px wide in a ${w[1]}px window`);
    await st.ctx.close();
  }
});

test("Play in browser opens the game, and a reload in the same tab stays in the game", async () => {
  const st = await open();
  await st.page.click("#landing-play");
  assert.deepEqual(await state(st), { landing: false, game: "club" });
  assert.equal(await st.page.evaluate(() => document.documentElement.classList.contains("landing")), false);
  await st.page.click("#club-skip");   // the game works as normal
  assert.equal((await state(st)).game, "home");
  await st.page.reload(); await st.page.waitForTimeout(300);
  assert.deepEqual(await state(st), { landing: false, game: "home" });
  // A new visit (new tab) sees the homepage again.
  const tab = await st.ctx.newPage(); await tab.goto(LIVE + "/"); await tab.waitForTimeout(300);
  assert.equal(await tab.locator("#landing").isVisible(), true);
  assert.deepEqual(st.errors, []);
  await st.ctx.close();
});

test("the privacy policy is linked from the homepage", async () => {
  const st = await open();
  await st.page.click("text=Privacy policy");
  await st.page.waitForLoadState();
  assert.match(st.page.url(), /\/privacy\.html$/);
  assert.match(await st.page.textContent("body"), /privacy/i);
  await st.ctx.close();
});

test("Android app: straight to the game, on launch and after a reload", async () => {
  const st = await open({ app: true });
  assert.deepEqual(await state(st), { landing: false, game: "club" });
  await st.page.reload(); await st.page.waitForTimeout(300);   // no referrer now; the tab remembers
  assert.deepEqual(await state(st), { landing: false, game: "club" });
  assert.deepEqual(st.errors, []);
  await st.ctx.close();
});

test("Android app: the homepage is never painted, not even for a moment", async () => {
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== LIVE) return route.abort();
    const file = path.join(ROOT, u.pathname === "/" ? "index.html" : u.pathname);
    try { route.fulfill({ status: 200, headers: SITE_HEADERS, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); }
    catch { route.fulfill({ status: 404 }); }
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(Document.prototype, "referrer", { get: () => "android-app://app.headsgone/" });
    window.__seen = false;
    new MutationObserver(() => { const l = document.getElementById("landing"); if (l && !l.hidden) window.__seen = true; })
      .observe(document, { subtree: true, childList: true, attributes: true });
  });
  await page.goto(LIVE + "/"); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__seen), false);
  await ctx.close();
});

test("installed copy (home screen): straight to the game", async () => {
  const st = await open({ installed: true });
  assert.deepEqual(await state(st), { landing: false, game: "club" });
  await st.ctx.close();
});

test("/?play and deep links like /#fulltime skip the homepage", async () => {
  const a = await open({ url: "/?play" });
  assert.deepEqual(await state(a), { landing: false, game: "club" });
  await a.ctx.close();
  const b = await open({ url: "/#fulltime" });
  assert.equal((await state(b)).landing, false);
  assert.equal(await b.page.locator("#demo").isVisible(), true);
  await b.ctx.close();
});

test("the example phone tilts down for got it and up for pass, through three players", async () => {
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== LIVE) return route.abort();
    if (u.pathname.startsWith("/api/")) return route.fulfill({ status: 204 });
    const file = path.join(ROOT, u.pathname === "/" ? "index.html" : u.pathname);
    try { route.fulfill({ status: 200, headers: SITE_HEADERS, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); }
    catch { route.fulfill({ status: 404 }); }
  });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(LIVE + "/");
  const seen = [];
  const look = () => page.evaluate(() => [document.getElementById("lp-name").textContent, document.getElementById("lp-phone").className.replace("lp-phone", "").trim()]);
  for (let t = 0; t < 9000; t += 200) {
    const [who, how] = await look();
    if (how && !seen.some(([w]) => w === who)) seen.push([who, how]);
    await page.clock.runFor(200);
  }
  assert.deepEqual(seen, [["Lamine Yamal", "got"], ["Alan Shearer", "got"], ["Pascal Groß", "pass"]]);
  // got = tilt down: the top edge comes towards you (negative rotateX); pass = tilt up.
  const css = await readFile(path.join(ROOT, "index.html"), "utf8");
  assert.match(css, /\.lp-phone\.got \{[^}]*rotateX\(-\d+deg\)/);
  assert.match(css, /\.lp-phone\.pass \{[^}]*rotateX\(\d+deg\)/);
  // Pressing Play stops it.
  await page.click("#landing-play");
  const before = await look();
  await page.clock.runFor(6000);
  assert.deepEqual(await look(), before);
  await ctx.close();
});

test("the example phone keeps still for people who ask for less motion", async () => {
  const ctx = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  await ctx.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== LIVE) return route.abort();
    const file = path.join(ROOT, u.pathname === "/" ? "index.html" : u.pathname);
    try { route.fulfill({ status: 200, headers: SITE_HEADERS, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: await readFile(file) }); }
    catch { route.fulfill({ status: 404 }); }
  });
  const page = await ctx.newPage();
  await page.clock.install();
  await page.goto(LIVE + "/");
  await page.clock.runFor(8000);
  assert.deepEqual(await page.evaluate(() => [document.getElementById("lp-name").textContent, document.getElementById("lp-phone").className]), ["Lamine Yamal", "lp-phone"]);
  await ctx.close();
});
