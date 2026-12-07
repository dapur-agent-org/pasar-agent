// Pure, DOM-free helpers for Pasar Agent's sample prices.
// Used by script.js (the page) and bridge/bridge-actions.js (the shared read),
// so both follow exactly the same rules. No DOM, no fetch, no side effects.
//
// Prices are SAMPLE prices for a demo (see prices.json), not live market prices.
// A cost estimate is therefore always labelled an estimate ("perkiraan").
//
// Unit conversion: prices are per kg, L, butir, batang, lembar, bungkus, ikat or
// buah. Recipes ask for g, ml, siung, sdt, sdm, papan and more. Exact conversions
// (g<->kg, ml<->L, same unit) need no approximation. Anything else uses the
// APPROX table below: standard kitchen approximations, documented here so the
// estimate can be checked. Items with no conversion are reported as not priced,
// never guessed silently.
export const APPROX_GRAMS = {
  // One piece, in grams.
  "bawang merah": { siung: 8 },
  "bawang putih": { siung: 5 },
  "cabai merah": { buah: 10 },
  "cabai rawit": { buah: 3 },
  "kemiri": { butir: 5 },
  "tomat": { buah: 100 },
  "tempe": { papan: 250 },
};
// One spoon, in grams (for items priced per kg) or ml (for items priced per L).
export const SPOON_GRAMS = { sdt: 5, sdm: 15 };
// One pack, in grams or ml, for items priced per bungkus and asked by spoon.
export const BUNGKUS_SIZE = {
  "kecap manis": { ml: 500 },
  "kecap asin": { ml: 500 },
  "saus tiram": { ml: 250 },
  "terasi": { g: 20 },
  "asam jawa": { g: 50 },
};

/**
 * Convert a requested amount into the price's unit.
 * Returns {qty} in price units, or {reason} when no conversion exists.
 */
export function toPriceUnit(price, amount, unit) {
  if (unit === price.unit) return { qty: amount };
  // Exact mass / volume conversions.
  if (price.unit === "kg" && unit === "g") return { qty: amount / 1000 };
  if (price.unit === "L" && unit === "ml") return { qty: amount / 1000 };
  if (price.unit === "g" && unit === "kg") return { qty: amount * 1000 };
  if (price.unit === "ml" && unit === "L") return { qty: amount * 1000 };
  // Approximate piece -> mass.
  const piece = (APPROX_GRAMS[price.item] || {})[unit];
  if (piece !== undefined && price.unit === "kg") return { qty: (amount * piece) / 1000 };
  if (piece !== undefined && price.unit === "g") return { qty: amount * piece };
  // Spoons -> mass (kg-priced) or volume (L-priced).
  if ((unit === "sdt" || unit === "sdm") && (price.unit === "kg" || price.unit === "L")) {
    return { qty: (amount * SPOON_GRAMS[unit]) / 1000 };
  }
  // Spoons -> fraction of a pack (bungkus-priced sauces and pastes).
  if ((unit === "sdt" || unit === "sdm") && price.unit === "bungkus") {
    const pack = BUNGKUS_SIZE[price.item];
    if (!pack) return { reason: `Tidak ada takaran per ${unit} untuk ${price.item} (dijual per bungkus).` };
    if (pack.ml !== undefined) return { qty: (amount * SPOON_GRAMS[unit]) / pack.ml };
    return { qty: (amount * SPOON_GRAMS[unit]) / pack.g };
  }
  // Grams -> fraction of a pack.
  if (unit === "g" && price.unit === "bungkus") {
    const pack = BUNGKUS_SIZE[price.item];
    if (!pack || pack.g === undefined) {
      return { reason: `Tidak ada takaran per gram untuk ${price.item} (dijual per bungkus).` };
    }
    return { qty: amount / pack.g };
  }
  return { reason: `Tidak bisa mengubah ${amount} ${unit} ${price.item} menjadi harga per ${price.unit}.` };
}

/** Format rupiah the way the page shows it, e.g. 12500 -> "Rp12.500". */
export function formatRupiah(value) {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

/**
 * Estimate the cost of shopping-list items from the sample price list.
 * items: [{item, amount, unit}]. Returns priced lines, a total, and the items
 * that could not be priced (no price, or no unit conversion) — never invented.
 */
export function estimateCost(priceData, items) {
  const byItem = new Map(priceData.prices.map((p) => [p.item, p]));
  const lines = [];
  const missing = [];
  const notPriced = [];
  let total = 0;
  for (const requested of items || []) {
    const price = byItem.get(requested.item);
    if (!price) {
      missing.push({ item: requested.item, amount: requested.amount, unit: requested.unit });
      continue;
    }
    const converted = toPriceUnit(price, requested.amount, requested.unit);
    if (converted.reason) {
      notPriced.push({ item: requested.item, amount: requested.amount, unit: requested.unit, reason: converted.reason });
      continue;
    }
    const lineTotal = Math.round(converted.qty * price.price);
    total += lineTotal;
    lines.push({
      item: requested.item,
      amount: requested.amount,
      unit: requested.unit,
      pricePerUnit: price.price,
      priceUnit: price.unit,
      lineTotal,
      lineTotalText: formatRupiah(lineTotal),
    });
  }
  return {
    ok: true,
    estimate: true,
    lines,
    total,
    totalText: formatRupiah(total),
    missing,
    notPriced,
    asOf: priceData.asOf,
    market: priceData.market,
    note: "Perkiraan dari harga contoh per 8 Desember 2026, bukan harga pasar real-time. Bahan tanpa harga atau tanpa konversi satuan tidak masuk total.",
  };
}
