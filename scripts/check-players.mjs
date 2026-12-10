// Weekly safety check: looks for players in any pack who have a recorded conviction or charge for a
// serious offence (sexual offences, offences against children, domestic violence, rape, murder...).
// Sources, both open: Wikidata's "convicted of" (P1399) and "charge" (P1595) on footballers, and the
// player's English Wikipedia categories (e.g. "English people convicted of rape").
// Anyone found who isn't already in BLOCKED_PLAYERS or KEPT_PLAYERS (blocklist.js) is written to
// scripts/player-check.json and scripts/player-check.md for the workflow to turn into a PR or issue.
// A person must confirm each one: a homonym or a vandalised page can produce a false match.
// Runs in GitHub Actions (.github/workflows/player-check.yml); needs wikidata.org and wikipedia.org.
import { readFile, writeFile } from "node:fs/promises";

const UA = "HeadsGone/0.3 (football party game; player safety check; github.com/matt-jeffries/heads-gone)";
const root = new URL("../", import.meta.url);
const window = {};
for (const f of ["blocklist.js", "categories.js", "wikidata-categories.js", "club-packs.js"])
  new Function("window", await readFile(new URL(f, root), "utf8"))(window);
const key = (n) => n.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Every player name in the game, with the packs they appear in.
const packsOf = new Map();
const add = (name, pack) => { const k = key(name); if (!packsOf.has(k)) packsOf.set(k, { name, packs: [] }); packsOf.get(k).packs.push(pack); };
for (const c of [...(window.CATEGORIES || []), ...(window.WIKIDATA_CATEGORIES || [])]) for (const p of c.players) add(p, c.id);
for (const [id, list] of Object.entries(window.CLUB_PACK_PLAYERS || {})) for (const p of list) add(p, id);
const reviewed = new Set([...(window.BLOCKED_PLAYERS || []), ...(window.KEPT_PLAYERS || [])].map(key));

// Offences that count. Anything else (driving, fraud, match-fixing, on-pitch) is ignored.
const SERIOUS = /rape|sexual|sex offen|indecen|child|underage|paedophil|pedophil|grooming|domestic|intimate partner|coercive|battery|assault|murder|manslaughter|homicide|kidnap|trafficking|stalking|voyeur/i;

async function getJSON(url, opts = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { ...opts, headers: { "User-Agent": UA, ...(opts.headers || {}) } });
    if (res.ok) return res.json();
    await wait(5000 * (attempt + 1));
  }
  throw new Error(`${url.slice(0, 60)}… failed`);
}

const found = new Map(); // key -> { name, packs, evidence: [] }
const flag = (name, evidence) => {
  const k = key(name);
  if (!packsOf.has(k) || reviewed.has(k)) return;
  if (!found.has(k)) found.set(k, { ...packsOf.get(k), evidence: [] });
  if (!found.get(k).evidence.includes(evidence)) found.get(k).evidence.push(evidence);
};

// 1. Wikidata: every footballer with a conviction or charge recorded.
const sparql = `
SELECT ?p ?pLabel ?crimeLabel ?kind WHERE {
  { ?p wdt:P1399 ?crime . BIND("convicted of" AS ?kind) } UNION { ?p wdt:P1595 ?crime . BIND("charged with" AS ?kind) }
  ?p wdt:P106 wd:Q937857 .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
try {
  const j = await getJSON(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
    { headers: { Accept: "application/sparql-results+json" } });
  for (const b of j.results.bindings) {
    if (!SERIOUS.test(b.crimeLabel.value)) continue;
    const qid = b.p.value.split("/").pop();
    flag(b.pLabel.value, `Wikidata ${qid}: ${b.kind.value} ${b.crimeLabel.value} (https://www.wikidata.org/wiki/${qid})`);
  }
} catch (e) { console.error("Wikidata:", e.message); }

// 2. English Wikipedia categories, 50 titles a request. Try "Name (footballer)" as well as "Name",
// and only trust a page that is itself about a footballer.
const CAT = /convicted of|sex offenders|rapists|child sexual abuse|domestic violence|charged with/i;
const names = [...packsOf.values()].map((v) => v.name).filter((n) => !reviewed.has(key(n)));
const titles = names.flatMap((n) => [n, `${n} (footballer)`]);
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const u = `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=categories&cllimit=max&titles=${encodeURIComponent(batch.join("|"))}`;
  try {
    const j = await getJSON(u);
    const back = new Map(); // final title -> asked title
    for (const r of [...(j.query.normalized || []), ...(j.query.redirects || [])]) back.set(r.to, back.get(r.from) || r.from);
    for (const page of j.query.pages || []) {
      const cats = (page.categories || []).map((c) => c.title.replace(/^Category:/, ""));
      if (!cats.some((c) => /footballers/i.test(c))) continue;
      const asked = (back.get(page.title) || page.title).replace(/ \(footballer\)$/, "");
      const hits = cats.filter((c) => CAT.test(c) && SERIOUS.test(c));
      for (const c of hits) flag(asked, `Wikipedia category "${c}" (https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))})`);
    }
  } catch (e) { console.error("Wikipedia:", e.message); }
  await wait(1000);
}

const list = [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
await writeFile(new URL("scripts/player-check.json", root), JSON.stringify(list, null, 2) + "\n");
const md = list.length
  ? `The weekly player check found ${list.length} player(s) in the game with a recorded conviction or charge for a serious offence. ` +
    `This PR adds them to \`BLOCKED_PLAYERS\` in \`blocklist.js\`, so merging it removes them from every pack. ` +
    `First check each one is the right person (a namesake or a vandalised page can cause a false match). ` +
    `To keep someone, move their name to \`KEPT_PLAYERS\` on this branch before merging and they won't be flagged again.\n\n` +
    list.map((p) => `### ${p.name}\nIn packs: ${p.packs.join(", ")}\n${p.evidence.map((e) => `- ${e}`).join("\n")}`).join("\n\n") + "\n"
  : "";
await writeFile(new URL("scripts/player-check.md", root), md);
console.log(list.length ? md : "No new problem players found.");
