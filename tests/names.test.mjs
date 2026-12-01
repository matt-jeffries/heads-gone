// Pack names must never be ambiguous: in the game, and in Play Console / Google's payment sheet,
// where the product title is all the player sees. Several clubs share a nickname (two Magpies,
// three Robins), so those carry the place: "The Magpies pack (Nottingham)".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["categories.js", "wikidata-categories.js", "clubs.js", "club-packs.js"])
  vm.runInContext(readFileSync(path.join(ROOT, f), "utf8"), ctx);
const { CATEGORIES = [], WIKIDATA_CATEGORIES = [], CLUBS, CLUB_PACK_PLAYERS } = ctx.window;

const csv = readFileSync(path.join(ROOT, "store/in-app-products.csv"), "utf8").trim().split(/\r?\n/).slice(1)
  .map((l) => { const [id, name, description, price] = JSON.parse(`[${l}]`); return { id, name, description, price }; });
const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const dupes = (xs) => xs.filter((x, i) => xs.indexOf(x) !== i);

test("Play product IDs and titles are unique and fit Play's limits", () => {
  assert.deepEqual(dupes(csv.map((p) => p.id)), []);
  assert.deepEqual(dupes(csv.map((p) => key(p.name))), [], "two products with the same title");
  for (const p of csv) {
    assert.match(p.id, /^(pack_[a-z0-9_-]{1,40}|all_clubs)$/, p.id);
    assert.ok(p.name.length <= 55 && p.description.length <= 200, `${p.id} title or description too long`);
  }
});

test("clubs sharing a nickname say which club in their Play title", () => {
  const byNick = {};
  for (const c of CLUBS) if (CLUB_PACK_PLAYERS[c.id]) (byNick[key(c.nick)] ||= []).push(c);
  const shared = Object.values(byNick).filter((g) => g.length > 1).flat();
  assert.ok(shared.length >= 2, "expected some shared nicknames (e.g. two Magpies)");
  for (const c of shared) {
    const row = csv.find((p) => p.id === "pack_" + c.id);
    assert.ok(row, `no Play product for ${c.id}`);
    assert.ok(row.name.endsWith(`(${c.place})`), `${row.id} is "${row.name}", should end "(${c.place})"`);
  }
});

test("every paid pack in the game has a Play product", () => {
  const ids = new Set(csv.map((p) => p.id));
  const packs = [...CATEGORIES, ...WIKIDATA_CATEGORIES].filter((c) => !c.free && c.id !== "mix").map((c) => c.id);
  for (const c of CLUBS) if (CLUB_PACK_PLAYERS[c.id] && !packs.includes(c.id)) packs.push(c.id);
  assert.deepEqual(packs.filter((id) => !ids.has("pack_" + id)), []);
});
