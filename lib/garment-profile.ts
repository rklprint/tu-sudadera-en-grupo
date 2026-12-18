import type { CatalogColor, CatalogProduct } from "./catalog";
import type { CatalogDesign } from "./customization-catalog";
import { currentHoodieMockup, HOODIE_MOCKUPS, hoodieMockupPath } from "./hoodie-mockups";

export type PhotoSize = 320 | 800 | 1200 | 2000;
export type GarmentModel = "18500" | "2000";
export type GarmentFace = "front" | "back";
type ProductIdentity = Pick<CatalogProduct, "slug" | "model">;
const models = {
  "18500": { slug: "sudadera-gildan-18500", model: "Gildan 18500" },
  "2000": { slug: "camiseta-personalizada", model: "Gildan 2000" },
} as const;

export function garmentPhoto(model: GarmentModel, slug: string, face: GarmentFace, size: PhotoSize = 2000) {
  return `/products/v2/${model}/${slug}/${face}-${size}.webp`;
}

/** Keep the profile tied to a known immutable file, never just a matching colour name. */
export function photoIdentity(src: string | undefined, face: GarmentFace) {
  const match = src?.match(/^\/products\/v2\/(18500|2000)\/([a-z-]+)\/(front|back)-(320|800|1200|2000)\.webp$/);
  if (!match || match[3] !== face) return undefined;
  const variant = HOODIE_MOCKUPS.find(item => item.slug === match[2]);
  if (!variant) return undefined;
  const model = match[1] as GarmentModel;
  return { model, slug: variant.slug, product: models[model] };
}

/**
 * Called only on the current public catalogue. Historical product_json and the
 * admin edit form retain their exact pair. Never replace a custom or partial pair.
 */
export function currentProductPhotos(
  product: ProductIdentity,
  managed: CatalogColor,
  original?: CatalogColor,
): CatalogColor {
  const model = product.model === models["18500"].model ? "18500" : "2000";
  if (product.slug !== models[model].slug || product.model !== models[model].model ||
      !original?.slug || managed.name !== original.name || managed.value !== original.value ||
      (managed.slug && managed.slug !== original.slug) ||
      (managed.assetKey && managed.assetKey !== original.assetKey)) return managed;
  const variant = HOODIE_MOCKUPS.find(item => item.slug === original.slug);
  if (!variant) return managed;
  for (const face of ["front", "back"] as const) {
    const src = face === "front" ? managed.frontImage : managed.backImage;
    if (!src) return managed;
    const identity = photoIdentity(src, face);
    if (identity?.model === model && identity.slug === variant.slug) continue;
    if (model === "18500") {
      const expected = hoodieMockupPath(variant.file, face);
      if (currentHoodieMockup(src, face) !== expected && src !== expected.replace("/definitive/", "/storefront/")) return managed;
    } else if (src !== `/products/camiseta/${variant.slug}/${face}.webp` &&
      src !== `/products/camiseta/storefront/${variant.slug}/${face}.webp`) return managed;
  }
  return {
    ...managed, slug: original.slug, assetKey: original.assetKey,
    frontImage: garmentPhoto(model, variant.slug, "front"),
    backImage: garmentPhoto(model, variant.slug, "back"),
  };
}

// Percentages of the uncropped square, shared by all four resolutions. On the
// size-S illustration the torso spans about 49% (18500) and 47% (2000).
// Fit A3 portrait on the back, A5 landscape on the chest. The physical proof
// remains authoritative as the textile, size and print technique may vary.
const profiles = {
  "18500": {
    back: { position: { x: 35.75, y: 34 }, size: { width: 28.5, height: 40 } },
    chest: { x: 50, y: 40, coordinatesWidth: 20, textWidth: 19, logoWidth: 12, scale: 4.25 },
    sleeve: { x: 20.5, y: 42, width: 5.7, rotation: 14 },
  },
  "2000": {
    back: { position: { x: 35, y: 24 }, size: { width: 30, height: 42 } },
    chest: { x: 50, y: 36, coordinatesWidth: 21, textWidth: 20, logoWidth: 13, scale: 4 },
    sleeve: { x: 19.8, y: 32, width: 5.5, rotation: 30 },
  },
} as const;

export function getGarmentProfile(product: ProductIdentity, color: CatalogColor, side: GarmentFace) {
  const info = photoIdentity(side === "front" ? color.frontImage : color.backImage, side);
  if (!info || info.product.slug !== product.slug || info.product.model !== product.model ||
      (color.slug && info.slug !== color.slug)) return undefined;
  return profiles[info.model];
}

export function profileSleeve(productSlug: string, src: string | undefined, side: GarmentFace) {
  const info = photoIdentity(src, side);
  if (!info || info.product.slug !== productSlug) return undefined;
  const area = profiles[info.model].sleeve;
  return side === "front" ? area : { ...area, x: 100 - area.x, rotation: -area.rotation };
}

/** Only re-fit the original TSG templates. A managed design may have its own placement. */
export function previewDesign(design: CatalogDesign | undefined, profile: ReturnType<typeof getGarmentProfile>) {
  if (!profile || !design || design.view !== "back" ||
      !["x", "number27", "number10", "colegas", "torredonjimeno", "tarragona"].includes(design.id) ||
      design.file !== `/designs/approved/${design.id}.webp`) return design;
  const { position: { x, y }, size: { width, height } } = design;
  const standard = profile === profiles["18500"]
    ? x === 36 && y === 43 && width === 28 && height === 34
    : x === 32 && y === 25 && width === 36 && height === 44;
  return standard ? { ...design, ...profile.back } : design;
}
