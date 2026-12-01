// Creates the in-app products in Play Console from store/in-app-products.csv.
// Play Console no longer imports CSV files, so this uses the Play Developer API instead.
//
// Prices are copied from a template product you make by hand first (pack_magpies at £0.99),
// so every pack gets the same local price in every country that Play Console worked out for it.
// all_clubs (£4.99) is made by hand too, so it is skipped here.
//
// Run from GitHub: Actions > "Create Play products" > Run workflow. Needs the repository secret
// GOOGLE_SERVICE_ACCOUNT (the same JSON key as in Vercel). DRY_RUN=1 lists what it would do.
import { readFileSync } from "node:fs";
import { createSign } from "node:crypto";

const PACKAGE = "app.headsgone";
const TEMPLATE = process.env.TEMPLATE || "pack_magpies";
const DRY = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";
// UPDATE_PRICES=1: don't create anything. Every existing pack gets the template's prices (e.g. after
// fixing the UK price on the template by hand) and its name and description from the CSV. The
// template itself only gets its name and description, so its prices stay exactly as set by hand.
const UPDATE = process.env.UPDATE_PRICES === "1" || process.env.UPDATE_PRICES === "true";
const BASE = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}`;

const b64url = (s) => Buffer.from(s).toString("base64url");
async function accessToken() {
  const key = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/androidpublisher",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(key.private_key, "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${sig}` }) });
  if (!r.ok) throw new Error(`Google sign-in failed (${r.status}): ${await r.text()}`);
  return (await r.json()).access_token;
}

// Tiny CSV reader for the quoted, comma-separated file.
function readCsv(path) {
  const rows = readFileSync(path, "utf8").trim().split(/\r?\n/).map((line) => {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur); return out;
  });
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const token = DRY && !process.env.GOOGLE_SERVICE_ACCOUNT ? null : await accessToken();
async function api(method, path, body) {
  const r = await fetch(BASE + path, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

const products = readCsv(new URL("../store/in-app-products.csv", import.meta.url));
const wanted = products.filter((p) => p["Product ID"] !== "all_clubs" && p["Product ID"] !== TEMPLATE);
console.log(`${products.length} products in the CSV; ${wanted.length} to create from template ${TEMPLATE}.`);
if (!token) { console.log("Dry run without a key: first five would be", wanted.slice(0, 5).map((p) => p["Product ID"])); process.exit(0); }

const tpl = await api("GET", `/oneTimeProducts/${TEMPLATE}`);
const opt = tpl.purchaseOptions?.[0];
if (!opt) throw new Error(`Template ${TEMPLATE} has no purchase option. Create it in Play Console with a price first.`);
const regionsVersion = { version: tpl.regionsVersion?.version || "2022/02" };
console.log(`Template: ${opt.regionalPricingAndAvailabilityConfigs?.length || 0} regions, purchase option "${opt.purchaseOptionId}", regions version ${regionsVersion.version}.`);
const money = (m) => m ? `${m.currencyCode} ${Number(m.units || 0) + (m.nanos || 0) / 1e9}` : "none";
const priceIn = (code) => money(opt.regionalPricingAndAvailabilityConfigs?.find((r) => r.regionCode === code)?.price);
console.log(`Template prices: UK ${priceIn("GB")}, US ${priceIn("US")}, Germany ${priceIn("DE")}, Ireland ${priceIn("IE")}.`);
// Read-only check of what Play holds for a few products (UK price, options, legacy flag).
if (DRY) for (const id of ["all_clubs", TEMPLATE, "pack_liverpool", "pack_manutd"]) {
  try {
    const p = await api("GET", `/oneTimeProducts/${id}`);
    for (const o of p.purchaseOptions || []) {
      const gb = o.regionalPricingAndAvailabilityConfigs?.find((r) => r.regionCode === "GB");
      console.log(`  ${id} "${p.listings?.[0]?.title}": option ${o.purchaseOptionId} state ${o.state} legacy ${o.buyOption?.legacyCompatible} UK ${money(gb?.price)} ${gb?.availability}`);
    }
  } catch (e) { console.log(`  ${id}: ${e.message.slice(0, 200)}`); }
}

const existing = new Set();
let pageToken = "";
do {
  const page = await api("GET", `/oneTimeProducts?pageSize=1000${pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : ""}`);
  for (const p of page.oneTimeProducts || []) existing.add(p.productId);
  pageToken = page.nextPageToken || "";
} while (pageToken);
const todo = wanted.filter((p) => UPDATE ? existing.has(p["Product ID"]) : !existing.has(p["Product ID"]));
console.log(`${existing.size} already in Play Console; ${todo.length} ${UPDATE ? "to update (prices, names, descriptions)" : "new to create"}.`);
const tplRow = products.find((p) => p["Product ID"] === TEMPLATE);
const listing = (p) => [{ languageCode: tpl.listings?.[0]?.languageCode || "en-GB", title: p["Name"], description: p["Description"] }];
if (DRY) {
  console.log(`Dry run, nothing changed. Would ${UPDATE ? "update" : "create"}:`, todo.map((p) => p["Product ID"]).join(", "));
  if (UPDATE) for (const p of [tplRow, ...todo].filter(Boolean)) console.log(`  ${p["Product ID"]}: "${p["Name"]}"`);
  process.exit(0);
}

const { state, ...optCopy } = opt; // state is set by Google
if (UPDATE) {
  for (let i = 0; i < todo.length; i += 50) {
    const chunk = todo.slice(i, i + 50);
    await api("POST", `/oneTimeProducts:batchUpdate`, { requests: chunk.map((p) => ({
      updateMask: "listings,purchaseOptions", regionsVersion,
      latencyTolerance: "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT",
      oneTimeProduct: { packageName: PACKAGE, productId: p["Product ID"], listings: listing(p), purchaseOptions: [optCopy] },
    })) });
    console.log(`Updated ${Math.min(i + 50, todo.length)} of ${todo.length}.`);
  }
  if (tplRow) {
    await api("POST", `/oneTimeProducts:batchUpdate`, { requests: [{
      updateMask: "listings", regionsVersion, latencyTolerance: "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT",
      oneTimeProduct: { packageName: PACKAGE, productId: TEMPLATE, listings: listing(tplRow) },
    }] });
    console.log(`Renamed the template ${TEMPLATE} to "${tplRow["Name"]}" (its prices are untouched).`);
  }
  console.log("Done. Check a pack or two in Play Console: the UK price should match the template, and names should be as in the CSV.");
  process.exit(0);
}
for (let i = 0; i < todo.length; i += 50) {
  const chunk = todo.slice(i, i + 50);
  await api("POST", `/oneTimeProducts:batchUpdate`, { requests: chunk.map((p) => ({
    allowMissing: true, updateMask: "listings,purchaseOptions,taxAndComplianceSettings", regionsVersion,
    latencyTolerance: "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT",
    oneTimeProduct: {
      packageName: PACKAGE, productId: p["Product ID"],
      listings: [{ languageCode: tpl.listings?.[0]?.languageCode || "en-GB", title: p["Name"], description: p["Description"] }],
      ...(tpl.taxAndComplianceSettings ? { taxAndComplianceSettings: tpl.taxAndComplianceSettings } : {}),
      purchaseOptions: [optCopy],
    },
  })) });
  await api("POST", `/oneTimeProducts/-/purchaseOptions:batchUpdateStates`, { requests: chunk.map((p) => ({
    activatePurchaseOptionRequest: { packageName: PACKAGE, productId: p["Product ID"], purchaseOptionId: opt.purchaseOptionId,
      latencyTolerance: "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT" },
  })) });
  console.log(`Created and activated ${Math.min(i + 50, todo.length)} of ${todo.length}.`);
}
console.log("Done.");
