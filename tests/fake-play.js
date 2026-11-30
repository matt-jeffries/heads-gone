// A stand-in for Google Play inside the Android app, for tests: fakes the Digital Goods API and
// Play's PaymentRequest sheet. Controlled from the test through window.__play.
(() => {
  const play = window.__play = {
    catalog: {},            // itemId -> price in GBP, e.g. { pack_magpies: "0.99" }
    purchases: [],          // [{ itemId, purchaseToken }]
    next: "pay",            // what the next payment sheet does: pay | cancel | pending | owned | error
    detailsFail: false, listFail: false, initDelay: 0, shown: 0, completes: [], n: 0,
  };
  window.getDigitalGoodsService = async (method) => {
    if (method !== "https://play.google.com/billing") throw new Error("unsupported");
    if (play.initDelay) await new Promise((r) => setTimeout(r, play.initDelay));
    return {
      async getDetails(ids) {
        if (play.detailsFail) throw new Error("details down");
        return ids.filter((id) => id in play.catalog).map((id) => ({ itemId: id, title: id, price: { currency: "GBP", value: play.catalog[id] } }));
      },
      async listPurchases() { if (play.listFail) throw new Error("list down"); return play.purchases.map((p) => ({ ...p })); },
    };
  };
  window.PaymentRequest = class {
    constructor(methods) { this.sku = methods[0].data.sku; }
    async show() {
      play.shown++;
      if (play.showing) throw new DOMException("already showing", "InvalidStateError");
      play.showing = true;
      await new Promise((r) => setTimeout(r, 50));
      play.showing = false;
      const mode = play.next;
      if (mode === "cancel") throw new DOMException("cancelled", "AbortError");
      if (mode === "owned" || mode === "error") throw new DOMException(mode, "OperationError");
      const purchaseToken = `tok-${this.sku}-${++play.n}-xxxxxxxx`;
      if (mode === "pay") play.purchases.push({ itemId: this.sku, purchaseToken });
      if (mode === "pending") play.pending = { itemId: this.sku, purchaseToken };
      return { details: { purchaseToken }, complete: async (r) => { play.completes.push(r); } };
    }
  };
})();
