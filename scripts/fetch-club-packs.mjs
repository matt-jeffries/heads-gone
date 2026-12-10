// Builds a player list for every club in clubs.js and writes club-packs.js plus the evidence
// behind every name (scripts/club-packs-evidence.json). Runs in GitHub Actions
// (.github/workflows/club-packs.yml); needs access to wikipedia.org and wikidata.org.
//
// Wikidata is open to anyone's edits, and vandalised labels ("Takuma ano"), joke club spells
// (Jason Statham at Manchester United) and youth-only players all reached the packs once. So:
//   1. Wikidata only suggests candidates: footballers whose P54 (member of sports team) is the club.
//   2. The name shown is the player's English Wikipedia article title, not the Wikidata label.
//   3. Every player must have a senior spell at the club in their Wikipedia infobox
//      ("Infobox football biography", clubsN/capsN, not youthclubsN) with at least MIN_APPS
//      league appearances there. Anyone else is dropped, however famous.
//   4. Fame (Wikipedia sitelink count) picks the best-known of those who pass.
// tests/club-packs.test.mjs fails if a name in club-packs.js has no evidence, too few appearances,
// or doesn't look like a name. Never edit club-packs.js by hand; rerun this.
import { readFile, writeFile } from "node:fs/promises";

const UA = "HeadsGone/0.3 (football party game; club pack builder; github.com/matt-jeffries/heads-gone)";
const MIN_APPS = 10;      // league appearances for the club, from the infobox
const FLOOR_APPS = 3;     // only if a small club can't fill its pack otherwise
const PACK_SIZE = 50;
const CANDIDATES = 160;   // best-known Wikidata candidates checked per club
const root = new URL("../", import.meta.url);
const titles = JSON.parse(await readFile(new URL("scripts/club-wiki.json", root), "utf8"));
const window = {};
new Function("window", await readFile(new URL("clubs.js", root), "utf8"))(window);
new Function("window", await readFile(new URL("blocklist.js", root), "utf8"))(window);
const existing = {};
try { new Function("window", await readFile(new URL("club-packs.js", root), "utf8"))(existing); } catch {}
const OLD = existing.CLUB_PACK_PLAYERS || {};
// Never include anyone on the blocklist (blocklist.js).
const nameKey = (n) => n.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const BLOCKED = new Set(window.BLOCKED_PLAYERS.map(nameKey));
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, accept) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, ...(accept ? { Accept: accept } : {}) } });
    if (res.ok) { try { return await res.json(); } catch {} }
    if (attempt >= 5) throw new Error(`${res.status} from ${url.slice(0, 80)}`);
    await wait(5000 * (attempt + 1));
  }
}
const WP = "https://en.wikipedia.org/w/api.php?format=json&formatversion=2&maxlag=5&";
const norm = (t) => { t = t.replace(/_/g, " ").replace(/\s+/g, " ").trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

// The club's article, every redirect to it, and its Wikidata item.
async function clubInfo(title) {
  const j = await getJSON(WP + `action=query&redirects=1&prop=pageprops|redirects&rdlimit=max&titles=${encodeURIComponent(title)}`);
  const page = j.query.pages[0];
  const names = new Set([norm(page.title), norm(title), ...(page.redirects || []).map((r) => norm(r.title))]);
  return { qid: page.pageprops?.wikibase_item, names };
}

async function candidates(q) {
  const sparql = `
SELECT ?p ?title ?pLabel (MAX(?links) AS ?fame) WHERE {
  ?p p:P54 ?st . ?st ps:P54 wd:${q} .
  FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
  ?p wdt:P106 wd:Q937857 ; wikibase:sitelinks ?links .
  ?article schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
GROUP BY ?p ?title ?pLabel
ORDER BY DESC(?fame)
LIMIT ${CANDIDATES}`;
  const j = await getJSON(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
    "application/sparql-results+json");
  return j.results.bindings.map((b) => ({
    qid: b.p.value.split("/").pop(), title: b.title.value, label: b.pLabel?.value || "", fame: +b.fame.value }));
}

// Infobox senior club spells for many articles at once, cached across clubs.
const infoboxCache = new Map();
async function infoboxes(titleList) {
  const todo = [...new Set(titleList)].filter((t) => !infoboxCache.has(t));
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    let cont = {};
    do {
      const qs = new URLSearchParams({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main",
        redirects: "1", titles: batch.join("|"), ...cont });
      const j = await getJSON(WP + qs);
      const back = {}; // article title as returned -> title we asked for
      for (const t of batch) back[norm(t)] = t;
      for (const r of [...(j.query.normalized || []), ...(j.query.redirects || [])]) back[norm(r.to)] = back[norm(r.from)] || r.from;
      for (const p of j.query.pages) {
        const text = p.revisions?.[0]?.slots?.main?.content;
        if (text == null) continue;
        infoboxCache.set(back[norm(p.title)] || p.title, parseInfobox(text));
      }
      cont = j.continue || null;
    } while (cont);
    for (const t of batch) if (!infoboxCache.has(t)) infoboxCache.set(t, null);
    await wait(300);
  }
}

// Returns { isFootballer, spells: [{ club, apps }] } from "Infobox football biography".
function parseInfobox(text) {
  const start = text.search(/\{\{\s*Infobox[ _]football[ _]biography/i);
  if (start < 0) return { isFootballer: false, spells: [] };
  let depth = 0, end = start;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === "{" && text[i + 1] === "{") { depth++; i++; }
    else if (text[i] === "}" && text[i + 1] === "}") { depth--; i++; if (depth === 0) { end = i + 1; break; } }
  }
  const box = text.slice(start, end).replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  // Split on the infobox's own pipes, not those inside [[links|...]] or {{templates|...}}.
  const field = {};
  let d = 0, cur = "";
  const parts = [];
  for (let i = 2; i < box.length - 2; i++) {
    const two = box.slice(i, i + 2);
    if (two === "[[" || two === "{{") { d++; cur += two; i++; continue; }
    if ((two === "]]" || two === "}}") && d > 0) { d--; cur += two; i++; continue; }
    if (box[i] === "|" && d === 0) { parts.push(cur); cur = ""; continue; }
    cur += box[i];
  }
  parts.push(cur);
  for (const part of parts) {
    const m = part.match(/^\s*([a-z_]+\d*)\s*=([\s\S]*)$/i);
    if (m) field[m[1].toLowerCase()] = m[2].trim();
  }
  const spells = [];
  for (let n = 1; n <= 60; n++) {
    const clubs = field["clubs" + n];
    if (clubs == null) continue;
    const link = clubs.match(/\[\[([^\]|#]+)/);
    if (!link) continue;
    const caps = (field["caps" + n] || "").replace(/\{\{0\}\}/g, "").match(/\d+/);
    spells.push({ club: norm(link[1]), apps: caps ? +caps[0] : 0 });
  }
  return { isFootballer: true, spells };
}

// Name shown in the game: the article title without "(footballer, born 1990)".
const display = (title) => title.replace(/\s*\([^)]*\)\s*$/, "").trim();
const looksLikeName = (n) => n.length >= 2 && n.length <= 40 && /^\p{Lu}[\p{L}\p{M} .'’-]*$/u.test(n);

const packs = {}, evidence = {}, log = [], audit = {};
for (const club of window.CLUBS) {
  if (ONLY && !ONLY.has(club.id)) { if (OLD[club.id]) packs[club.id] = OLD[club.id]; continue; }
  const size = OLD[club.id]?.length >= 20 ? OLD[club.id].length : PACK_SIZE; // keep pack sizes
  try {
    const { qid, names } = await clubInfo(titles[club.id]);
    if (!qid) { log.push(`${club.id}: no Wikidata item for "${titles[club.id]}"`); continue; }
    const cands = await candidates(qid);
    await infoboxes(cands.map((c) => c.title));
    const rows = [], dropped = { noInfobox: 0, notAtClub: 0, fewApps: 0, blocked: 0, badName: 0 };
    const seen = new Set(), why = {};
    const note = (c, name, reason) => { why[nameKey(name)] = reason; if (c.label) why[nameKey(c.label)] ||= reason; };
    for (const c of cands) {
      const name = display(c.title);
      if (seen.has(c.qid)) continue;
      seen.add(c.qid);
      if (BLOCKED.has(nameKey(name)) || BLOCKED.has(nameKey(c.label))) { dropped.blocked++; note(c, name, "blocklist"); continue; }
      if (!looksLikeName(name)) { dropped.badName++; note(c, name, "bad name"); continue; }
      const box = infoboxCache.get(c.title);
      if (!box?.isFootballer) { dropped.noInfobox++; note(c, name, "no football infobox (not a footballer)"); continue; }
      const apps = box.spells.filter((s) => names.has(s.club)).reduce((a, s) => a + s.apps, 0);
      const atClub = box.spells.some((s) => names.has(s.club));
      if (!atClub) { dropped.notAtClub++; note(c, name, "no senior spell at the club"); continue; }
      note(c, name, apps < MIN_APPS ? `only ${apps} league apps` : `${apps} apps, but less famous than the 50 chosen`);
      if (c.label && nameKey(c.label) !== nameKey(name)) why[nameKey(c.label)] = `Wikidata label is wrong, real name ${name}`;
      rows.push({ name, qid: c.qid, title: c.title, label: c.label, fame: c.fame, apps });
    }
    let chosen = rows.filter((r) => r.apps >= MIN_APPS);
    if (chosen.length < size) chosen = chosen.concat(rows.filter((r) => r.apps < MIN_APPS && r.apps >= FLOOR_APPS));
    // Two different players with the same display name would be confusing: keep the better known.
    const byName = new Set();
    chosen = chosen.filter((r) => !byName.has(nameKey(r.name)) && byName.add(nameKey(r.name))).slice(0, size);
    const relabelled = chosen.filter((r) => r.label && nameKey(r.label) !== nameKey(r.name)).map((r) => `${r.label} -> ${r.name}`);
    log.push(`${club.id}: ${qid} ${cands.length} candidates, ${rows.length} played for the club, ${chosen.length}/${size} chosen; dropped ${JSON.stringify(dropped)}` +
      (relabelled.length ? `; Wikidata label differs: ${relabelled.join("; ")}` : ""));
    const keep = new Set(chosen.map((r) => nameKey(r.name)));
    audit[club.id] = {
      removed: (OLD[club.id] || []).filter((n) => !keep.has(nameKey(n))).map((n) => [n, why[nameKey(n)] || "not a footballer with a Wikidata spell at the club"]),
      added: chosen.filter((r) => !(OLD[club.id] || []).some((n) => nameKey(n) === nameKey(r.name))).map((r) => r.name),
    };
    if (chosen.length >= 20) {
      packs[club.id] = chosen.map((r) => r.name);
      evidence[club.id] = Object.fromEntries(chosen.map((r) => [r.name, { qid: r.qid, article: r.title, apps: r.apps }]));
    } else if (OLD[club.id]) log.push(`${club.id}: kept old list, too few verified players`);
  } catch (e) { log.push(`${club.id}: ${e.message}`); }
  await wait(1500);
}

if (ONLY) { // a partial run keeps the other clubs' evidence
  try { Object.assign(evidence, Object.fromEntries(Object.entries(JSON.parse(await readFile(new URL("scripts/club-packs-evidence.json", root), "utf8"))).filter(([id]) => !ONLY.has(id)))); } catch {}
}
const ordered = (o) => Object.fromEntries(window.CLUBS.filter((c) => o[c.id]).map((c) => [c.id, o[c.id]]));
await writeFile(new URL("club-packs.js", root),
  `// Generated by scripts/fetch-club-packs.mjs on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand.\n` +
  `window.CLUB_PACK_PLAYERS = ${JSON.stringify(ordered(packs))};\n`);
await writeFile(new URL("scripts/club-packs-evidence.json", root), JSON.stringify(ordered(evidence), null, 1) + "\n");
await writeFile(new URL("scripts/club-packs-audit.json", root), JSON.stringify(audit, null, 1) + "\n");
await writeFile(new URL("scripts/club-packs-log.txt", root), log.join("\n") + "\n");
console.log(log.join("\n"));
console.log(`Wrote ${Object.keys(packs).length} club packs`);
