// Every player in every pack must look like a real name, and every club pack built from Wikidata
// must be backed by evidence that the player made senior appearances for that club
// (scripts/club-packs-evidence.json, written by scripts/fetch-club-packs.mjs from Wikipedia infoboxes).
// Vandalised Wikidata once put "elpisha", "Takuma ano" and Jason Statham into the packs.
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
const EVIDENCE = JSON.parse(readFileSync(path.join(ROOT, "scripts/club-packs-evidence.json"), "utf8"));
const key = (n) => n.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const handMade = new Set(CATEGORIES.map((c) => c.id));
const clubPacks = Object.entries(CLUB_PACK_PLAYERS).filter(([id]) => !handMade.has(id));
const allPacks = [...CATEGORIES, ...WIKIDATA_CATEGORIES].map((c) => [c.id, c.players]).concat(clubPacks);

// Lower-case words allowed inside a name ("Robin van Persie", "Ricardo de Sousa Esgaio").
const PARTICLES = new Set(["van", "von", "der", "den", "de", "del", "della", "di", "da", "das", "do", "dos", "du", "la", "le",
  "y", "e", "of", "bin", "ben", "el", "al", "ter", "ten", "af", "zu", "op", "het", "'t", "dei", "degli", "st."]);
export function nameProblem(n) {
  if (typeof n !== "string") return "not text";
  if (n !== n.trim() || /\s{2}/.test(n)) return "stray spaces";
  if (n.length < 2 || n.length > 40) return "odd length";
  if (!/^[\p{L}\p{M} .'’-]+$/u.test(n)) return "digits or symbols";
  for (const w of n.split(/[ ]/)) {
    const bare = w.replace(/^[\p{Ll}]+['’]/u, ""); // d'Artagnan, N'Golo stay fine
    if (/^\p{Ll}/u.test(bare) && !PARTICLES.has(w.toLowerCase()) && !/^(al|el|ben|bin|abu|ibn)-/.test(w)) return `lower-case word "${w}"`;
    if (/[\p{Lu}]{2,}/u.test(w.slice(1)) && !/^(Mc|Mac|De|Di|Da|Le|La|O['’])/u.test(w) && w !== w.toUpperCase()) return `odd capitals in "${w}"`;
  }
  // Keyboard mashing: six consonants in a row ("Paunovićhshsjs") or a letter four times.
  if (/[bcdfghjklmnpqrstvwxzćčđšžłńśźżřňťď]{6,}/iu.test(key(n).replace(/sch/g, "s"))) return "keyboard mash";
  if (/(\p{L})\1\1/u.test(n.toLowerCase())) return "repeated letters";
  return null;
}

test("every player in every pack looks like a real name", () => {
  const bad = allPacks.flatMap(([id, ps]) => ps.map((p) => [id, p, nameProblem(p)]).filter((x) => x[2]));
  assert.deepEqual(bad.map(([id, p, why]) => `${id}: ${p} (${why})`), []);
});

test("the name check catches the junk that once got in", () => {
  for (const n of ["elpisha", "Takuma ano", "Veljko Paunovićhshsjs", "Q12345", "Messi2", "  Pelé", "aaa"])
    assert.ok(nameProblem(n), n);
  for (const n of ["Robin van Persie", "N'Golo Kanté", "Wojciech Szczęsny", "Kevin De Bruyne", "Pelé", "Bastian Schweinsteiger",
    "Jamie McDonnell", "John O'Shea", "Dele Alli", "Hirschfeld", "Ricardo de Sousa", "Fredrik Ljungberg"])
    assert.equal(nameProblem(n), null, n);
});

test("no pack lists the same player twice", () => {
  const dupes = allPacks.flatMap(([id, ps]) => ps.filter((p, i) => ps.findIndex((q) => key(q) === key(p)) !== i).map((p) => `${id}: ${p}`));
  assert.deepEqual(dupes, []);
});

test("every club pack player made senior appearances for that club", () => {
  const missing = [];
  for (const [id, players] of clubPacks) {
    const ev = EVIDENCE[id] || {};
    for (const p of players) {
      const e = ev[p];
      if (!e) { missing.push(`${id}: ${p} (no evidence)`); continue; }
      if (!/^Q\d+$/.test(e.qid) || !e.article) missing.push(`${id}: ${p} (no Wikidata/Wikipedia link)`);
      if (!(e.apps >= 3)) missing.push(`${id}: ${p} (only ${e.apps} league apps)`);
      if (key(e.article.replace(/\s*\([^)]*\)\s*$/, "")) !== key(p)) missing.push(`${id}: ${p} (name differs from article "${e.article}")`);
    }
  }
  assert.deepEqual(missing, []);
});

test("club packs stay full and well known", () => {
  for (const club of CLUBS) {
    if (handMade.has(club.id)) continue;
    const players = CLUB_PACK_PLAYERS[club.id] || [];
    // Salford only reached the Football League in 2019, so few of their players have 10+ league games there.
    assert.ok(players.length >= (club.id === "salford" ? 30 : 45), `${club.id} has ${players.length} players`);
    const thin = players.filter((p) => EVIDENCE[club.id]?.[p]?.apps < 10).length;
    assert.ok(thin <= (club.id === "salford" ? 12 : 5), `${club.id} has ${thin} players with under 10 league apps`);
  }
});

test("names reported as junk are gone for good", () => {
  const all = new Set(allPacks.flatMap(([, ps]) => ps.map(key)));
  for (const n of ["Jason Statham", "elpisha", "Takuma ano", "Veljko Paunovićhshsjs", "Juan Mata Pata"]) assert.ok(!all.has(key(n)), n);
});
