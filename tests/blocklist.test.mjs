// No one on the blocklist (blocklist.js) may appear in any pack, however the data was made.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["blocklist.js", "categories.js", "wikidata-categories.js", "club-packs.js"])
  vm.runInContext(readFileSync(path.join(ROOT, f), "utf8"), ctx);
const { BLOCKED_PLAYERS, CATEGORIES = [], WIKIDATA_CATEGORIES = [], CLUB_PACK_PLAYERS = {} } = ctx.window;
const key = (n) => n.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

test("the blocklist names the players reported", () => {
  for (const n of ["Adam Johnson", "Mason Greenwood"]) assert.ok(BLOCKED_PLAYERS.includes(n), n);
});

test("no blocked player is in any pack", () => {
  const blocked = new Set(BLOCKED_PLAYERS.map(key));
  const packs = [...CATEGORIES, ...WIKIDATA_CATEGORIES].map((c) => [c.id, c.players])
    .concat(Object.entries(CLUB_PACK_PLAYERS));
  const found = packs.flatMap(([id, players]) => players.filter((p) => blocked.has(key(p))).map((p) => `${id}: ${p}`));
  assert.deepEqual(found, []);
});

test("the game, the service worker and both Wikidata scripts use the blocklist", () => {
  const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
  assert.match(read("index.html"), /<script src="blocklist.js"><\/script>[\s\S]*BLOCKED_PLAYERS/);
  assert.match(read("sw.js"), /"blocklist.js"/);
  for (const f of ["scripts/fetch-club-packs.mjs", "scripts/fetch-wikidata.mjs"]) assert.match(read(f), /blocklist\.js/, f);
});
