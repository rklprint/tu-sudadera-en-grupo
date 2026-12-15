import { DEFAULT_CATALOG, type CatalogProduct } from "./catalog";
import { readCatalog } from "./catalog-store";
export async function publicCatalog(): Promise<{
  products: readonly CatalogProduct[];
  reference: boolean;
}> {
  try {
    return { products: await readCatalog(), reference: false };
  } catch {
    return { products: DEFAULT_CATALOG, reference: true };
  }
}
export function fromPrice(product: CatalogProduct) {
  const tiers = product.priceTiers
    .filter((t) => t.unitPriceCents !== null)
    .sort((a, b) => a.unitPriceCents! - b.unitPriceCents!);
  return product.quoteOnly ? null : tiers[0] || null;
}
