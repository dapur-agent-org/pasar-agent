// Registers Pasar Agent's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Operations return {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures. A throw is reported as "unknown".
// Import the page script by the same URL the page uses (no ?v= query), or the actions
// get a second, separate copy of the page state.
import { App } from "./script.js";

/**
 * Describes the site's operations as actions the agents can call.
 *
 * Each action wraps a function the page already uses, so the assistant and the manual
 * UI share one set of rules. The runtime validates arguments against inputSchema before
 * execute runs. This site has no irreversible actions: nothing is ordered, paid or sent.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.getPriceAction());
  }

  static readStateAction() {
    return {
      name: "get_market_state",
      description:
        "Read Pasar Agent's sample price list: market name, the date the prices are from, and every priced ingredient with its sample price and unit. Prices are samples for a demo, not live market prices. Call it before answering what an ingredient costs in general, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static getPriceAction() {
    return {
      name: "get_price",
      description:
        "Estimate the cost of a list of ingredients from the sample prices. Give each item's name, amount and unit exactly as the shopping list states them. Returns one priced line per item that has a price and a unit conversion, a total estimate, and the items that could not be priced (no price, or no unit conversion) — those are left out of the total, never guessed. Always say the total is an estimate from sample prices dated 8 December 2026, not a live market price.",
      effect: "read",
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
      execute: (args) => App.page.getPrice(args),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
