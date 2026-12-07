// The actions Pasar Agent shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// The shared read returns only what the public page shows (the sample price list), so it
// is shared with every site ("*"). It reads the bundled prices.json, never the page
// or what one visitor did on it.
import { estimateCost } from "../js/price-tools.js";

/**
 * Shares Pasar Agent's price read with the partner sites that call its network.
 *
 * A partner's agent calls it from the partner's page. Each read runs here, in a hidden
 * frame on this site's origin, with this site's own code. Nothing here can see the page
 * or what one visitor did on it.
 */
class BridgeActions {
  /**
   * Every site on the web, for a read that returns only what the public page shows.
   * The sample price list is public page content, so any calling site may read it.
   */
  static EVERY_SITE = ["*"];

  /** The bundled price data, loaded once and cached. */
  static pricesPromise = null;

  static loadPrices() {
    if (!BridgeActions.pricesPromise) {
      BridgeActions.pricesPromise = fetch(new URL("../prices.json", import.meta.url)).then((response) => {
        if (!response.ok) throw new Error(`prices.json answered ${response.status}.`);
        return response.json();
      });
    }
    return BridgeActions.pricesPromise;
  }

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.getPriceAction());
  }

  static getPriceAction() {
    return {
      // The page's own action has the same name and input, so the network's instructions
      // fit both.
      name: "get_price",
      description:
        "Estimate the cost of a list of ingredients from Pasar Agent's sample prices. Give each item's name, amount and unit exactly as the shopping list states them. Returns one priced line per item that has a price and a unit conversion, a total estimate, and the items that could not be priced (no price, or no unit conversion) — those are left out of the total, never guessed. Always say the total is an estimate from sample prices dated 8 December 2026, not a live market price.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: 40,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["item", "amount", "unit"],
              properties: {
                item: {
                  type: "string",
                  minLength: 1,
                  maxLength: 40,
                  description: "Ingredient name, such as bawang merah or daging sapi.",
                },
                amount: {
                  type: "number",
                  minimum: 0.01,
                  description: "Amount needed.",
                },
                unit: {
                  type: "string",
                  minLength: 1,
                  maxLength: 10,
                  description: "Unit of the amount, such as g, kg, ml, siung, buah, sdt or sdm.",
                },
              },
            },
            description: "Ingredients to price, with amounts and units.",
          },
        },
      },
      execute: async (args) => {
        const priceData = await BridgeActions.loadPrices();
        const items = Array.isArray(args.items) ? args.items : [];
        if (items.length === 0) {
          return { ok: false, reason: "Sebutkan bahan dan jumlahnya.", field: "items" };
        }
        return estimateCost(priceData, items);
      },
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
