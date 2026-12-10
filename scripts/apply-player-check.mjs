// Adds every player in scripts/player-check.json to BLOCKED_PLAYERS in blocklist.js, each with the
// evidence the check found as its comment. Used by .github/workflows/player-check.yml to open a PR,
// so merging that PR is what removes them. Usage: node scripts/apply-player-check.mjs [json] [blocklist]
import { readFile, writeFile } from "node:fs/promises";

export function addToBlocklist(src, players) {
  const start = src.indexOf("window.BLOCKED_PLAYERS = [");
  const end = src.indexOf("\n];", start);
  if (start < 0 || end < 0) throw new Error("BLOCKED_PLAYERS not found in blocklist.js");
  const lines = players.map((p) => {
    const why = (p.evidence[0] || "").replace(/\s*\(https?:[^)]*\)\s*$/, "").replace(/\s+/g, " ");
    return `\n  ${JSON.stringify(p.name)}, // weekly check: ${why} - confirm before merging`;
  }).join("");
  return src.slice(0, end) + lines + src.slice(end);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const root = new URL("../", import.meta.url);
  const json = process.argv[2] || new URL("scripts/player-check.json", root);
  const file = process.argv[3] || new URL("blocklist.js", root);
  const players = JSON.parse(await readFile(json, "utf8"));
  if (players.length) await writeFile(file, addToBlocklist(await readFile(file, "utf8"), players));
  console.log(`Added ${players.length} player(s) to the blocklist`);
}
