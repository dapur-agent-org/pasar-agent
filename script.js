// Pasar Agent page script. Exports the page object (App.page) that the
// assistant's actions wrap, so the page's own UI and the agent follow the
// same rules. Loaded as a module from index.html.
//
// In the browser the price data is fetched from prices.json before this
// module finishes loading (top-level await), so App.page exists by the time
// site-actions.js runs. In Node (tests) there is no window: the module only
// defines the class, and the test sets App.page itself.
import { estimateCost, formatRupiah } from "./js/price-tools.js";

export class PasarPage {
  constructor(priceData) {
    this.priceData = priceData;
    this.byItem = new Map(priceData.prices.map((p) => [p.item, p]));
    this.lastEstimate = null;
  }

  /** Plain-JSON state for the agent and the page. Copies, never live objects. */
  getState() {
    return {
      market: this.priceData.market,
      asOf: this.priceData.asOf,
      currency: this.priceData.currency,
      note: this.priceData.note,
      priceCount: this.priceData.prices.length,
      prices: this.priceData.prices.map((p) => ({ ...p, priceText: formatRupiah(p.price) })),
      lastEstimate: this.lastEstimate,
    };
  }

  getPrice(args) {
    const items = Array.isArray(args.items) ? args.items : [];
    if (items.length === 0) {
      return { ok: false, reason: "Sebutkan bahan dan jumlahnya.", field: "items" };
    }
    for (const item of items) {
      if (!item || typeof item.item !== "string" || item.item.trim() === "") {
        return { ok: false, reason: "Setiap bahan harus punya nama.", field: "items" };
      }
      if (typeof item.amount !== "number" || !(item.amount > 0)) {
        return { ok: false, reason: `Jumlah untuk ${item.item} harus angka lebih dari 0.`, field: "items" };
      }
      if (typeof item.unit !== "string" || item.unit.trim() === "") {
        return { ok: false, reason: `Satuan untuk ${item.item} harus diisi.`, field: "items" };
      }
    }
    const result = estimateCost(this.priceData, items);
    this.lastEstimate = result;
    return result;
  }
}

export const App = { page: null };

// ---- Browser only: load data, create the page, wire the UI. ----
if (typeof window !== "undefined") {
  const data = await fetch(new URL("prices.json", import.meta.url)).then((response) => {
    if (!response.ok) throw new Error(`prices.json answered ${response.status}`);
    return response.json();
  });
  App.page = new PasarPage(data);
  wireUi(App.page);
}

/** Render the price table on the page. */
function wireUi(page) {
  const table = document.getElementById("price-table");
  if (!table) return;
  const rows = page.priceData.prices
    .map(
      (p) => `<tr><td>${escapeHtml(p.item)}</td><td>${formatRupiah(p.price)}</td><td>per ${escapeHtml(p.unit)}</td></tr>`
    )
    .join("");
  table.innerHTML = `<table>
    <thead><tr><th>Bahan</th><th>Harga contoh</th><th>Satuan</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="note">${escapeHtml(page.priceData.note)} Per ${escapeHtml(page.priceData.asOf)}.</p>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
