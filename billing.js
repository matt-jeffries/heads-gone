// Google Play Billing for the Android app (a Trusted Web Activity), via the Digital Goods API.
// On the website none of this exists, so Billing.available stays false and the game falls back.
// Each purchase is checked and acknowledged by api/verify.mjs.
// Product IDs: "pack_<pack id>" for one pack, "all_clubs" for every club pack.
window.Billing = (() => {
  const PLAY = "https://play.google.com/billing";
  let service = null;
  const prices = {};
  const fmt = (p) => { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: p.currency }).format(Number(p.value)); } catch { return `${p.value} ${p.currency}`; } };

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
  // not acknowledged within three days). "ok", "pending", "invalid", or "offline" if the
  // server couldn't be reached, in which case the next launch tries again.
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
  // Item ids the player owns on this Google account. Each one is (re)checked with the server,
  // which also acknowledges any purchase that missed it the first time.
  async function owned() {
    if (!service) return [];
    let list = [];
    try { list = await service.listPurchases(); } catch { return []; }
    const checks = await Promise.all(list.map(async (p) => [p.itemId, await verify(p.itemId, p.purchaseToken)]));
    return checks.filter(([, v]) => v === "ok" || v === "offline").map(([id]) => id);
  }
  // Opens Google's payment sheet. Resolves "ok" when paid, "pending" when Google is waiting
  // on the money (e.g. cash at a shop), or false when cancelled or refused.
  async function buy(itemId) {
    if (!service || !window.PaymentRequest) return false;
    // The total is required by PaymentRequest but ignored: Play Console sets the price.
    const req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: itemId } }],
      { total: { label: "Total", amount: { currency: "GBP", value: "0" } } });
    let res;
    try { res = await req.show(); } catch (e) {
      if (e && e.name !== "AbortError") console.warn("Purchase failed", e);
      return false;
    }
    const token = res.details && res.details.purchaseToken;
    const v = token ? await verify(itemId, token) : "invalid";
    try { await res.complete(v === "invalid" ? "fail" : "success"); } catch {}
    return v === "ok" || v === "offline" ? "ok" : v === "pending" ? "pending" : false;
  }
  return { init, owned, buy, prices, get available() { return Boolean(service); } };
})();
