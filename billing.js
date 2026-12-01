// Google Play Billing for the Android app (a Trusted Web Activity), via the Digital Goods API.
// On the website none of this exists, so Billing.available stays false and the game falls back.
// Each purchase is checked and acknowledged by api/verify.mjs.
// Product IDs: "pack_<pack id>" for one pack, "all_clubs" for every club pack.
window.Billing = (() => {
  const PLAY = "https://play.google.com/billing";
  const RECHECK = 24 * 60 * 60 * 1000;   // re-ask the server about a purchase at most once a day
  let service = null;
  const prices = {};
  const fmt = (p) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: p.currency }).format(Number(p.value)); } catch { return `${p.value} ${p.currency}`; } };

  // Purchases seen on this device: itemId -> { token, status, checked }. Kept so that a purchase
  // Google later refunds (and drops from listPurchases) can be checked and locked again.
  const KEY = "whoareya:purchases";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const record = (itemId, token, status) => { const all = load(); all[itemId] = { token, status, checked: Date.now() }; save(all); };

  async function init(itemIds) {
    if (!("getDigitalGoodsService" in window)) return false;
    try { service = await window.getDigitalGoodsService(PLAY); } catch { service = null; }
    if (!service) return false;
    try {
      // getDetails takes a list; ask in chunks to stay well inside any limit.
      for (let i = 0; i < itemIds.length; i += 50) {
        for (const d of await service.getDetails(itemIds.slice(i, i + 50))) prices[d.itemId] = fmt(d.price);
      }
    } catch (e) { console.warn("Billing details failed", e); }
    return true;
  }

  // Asks our server to check a purchase with Google and acknowledge it (Play refunds anything
  // not acknowledged within three days). "ok", "pending", "invalid" (forged, cancelled or
  // refunded), or "offline" if the server couldn't answer, in which case we try again later.
  async function verify(itemId, purchaseToken) {
    try {
      const r = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, purchaseToken }) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) return "ok";
      if (j.state === "pending") return "pending";
      if (j.state === "invalid" || j.state === "cancelled") return "invalid";
      return "offline";
    } catch { return "offline"; }
  }
  // Runs fn over items, a few at a time, so a big collection doesn't flood the server.
  async function each(items, fn, n = 4) {
    const queue = [...items];
    await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await fn(queue.shift()); }));
  }

  // What this Google account owns. Returns { owned: [itemId], revoked: [itemId] }, or null when
  // Google Play couldn't be asked (then nothing should change). A purchase is only revoked when
  // our server positively says Google cancelled or refunded it, never because of a network blip.
  async function sync() {
    if (!service) return null;
    let list;
    try { list = await service.listPurchases(); } catch { return null; }
    const seen = load(), owned = new Set(), revoked = [];
    const stale = (s) => !s || s.status !== "ok" || Date.now() - s.checked > RECHECK;
    const listed = new Set(list.map((p) => p.itemId));
    await each(list, async (p) => {
      const prev = seen[p.itemId];
      if (!stale(prev) && prev.token === p.purchaseToken) { owned.add(p.itemId); return; }
      const v = await verify(p.itemId, p.purchaseToken);
      if (v === "ok" || v === "offline") owned.add(p.itemId);
      if (v !== "offline") record(p.itemId, p.purchaseToken, v);
    });
    // Bought on this device but no longer listed (refunded, or a different Google account):
    // ask the server every time, since this is rare and is how refunds get noticed.
    await each(Object.keys(seen).filter((id) => !listed.has(id)), async (id) => {
      const prev = seen[id];
      if (prev.status === "invalid") { revoked.push(id); return; }
      const v = await verify(id, prev.token);
      if (v === "invalid") { revoked.push(id); record(id, prev.token, v); }
      else if (v === "ok") { owned.add(id); record(id, prev.token, v); }
      else if (v === "offline") owned.add(id);
    });
    return { owned: [...owned], revoked };
  }

  // Opens Google's payment sheet. Resolves "ok" when paid, "pending" when Google is waiting
  // on the money (e.g. cash at a shop), "cancelled" when the player closed the sheet, or
  // "failed" (which includes "you already own this", so the caller should sync()).
  let open = false, lastError = "";
  async function buy(itemId) {
    if (!service || !window.PaymentRequest) return "failed";
    if (open) return "busy";
    open = true;
    try {
      // The total is required by PaymentRequest but ignored: Play Console sets the price.
      const req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: itemId } }],
        { total: { label: "Total", amount: { currency: "GBP", value: "0" } } });
      let res;
      try { res = await req.show(); } catch (e) {
        if (e && e.name === "AbortError") return "cancelled";
        console.warn("Purchase failed", e);
        lastError = `${e?.name || "Error"}: ${String(e?.message || "").slice(0, 120)}`;
        return "failed";
      }
      const token = res.details && res.details.purchaseToken;
      const v = token ? await verify(itemId, token) : "invalid";
      try { await res.complete(v === "invalid" ? "fail" : "success"); } catch {}
      if (token) record(itemId, token, v === "offline" ? "unchecked" : v);
      return v === "ok" || v === "offline" ? "ok" : v === "pending" ? "pending" : "failed";
    } finally { open = false; }
  }
  return { init, sync, buy, prices, get lastError() { return lastError; }, get available() { return Boolean(service); } };
})();
