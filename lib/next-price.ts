import type { CatalogProduct } from "./catalog";
import { pricingForSelection } from "./commercial";
import type { DesignDraft } from "./design-draft";

/** Never extrapolate across an unpriced band or round euros before comparison. */
export function nextPrice(product: CatalogProduct, amount: number, draft: DesignDraft) {
  const tier = product.priceTiers.find(t => amount >= t.min && (t.max === null || amount <= t.max));
  if (!tier?.max || tier.max >= 10000) return null;
  const next = tier.max + 1;
  const unit = pricingForSelection(product, amount, draft).quotedUnitPriceCents;
  const newUnit = pricingForSelection(product, next, draft).quotedUnitPriceCents;
  if (unit === null || newUnit === null || newUnit >= unit) return null;
  return { next, newUnit, difference: unit * amount - newUnit * next };
}
