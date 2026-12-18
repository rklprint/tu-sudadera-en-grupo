import { HOODIE_MOCKUPS, hoodieMockupSwatch, isDefinitiveHoodieMockup } from "./hoodie-mockups";
import type { CatalogColor } from "./catalog";
import { garmentPhoto, photoIdentity, type PhotoSize } from "./garment-profile";
import swatches from "./product-swatches-v2.json";

// Sampled from the centre of each shirt. Keep the saved catalog values intact.
const shirtColors = new Map([
  ["granate", "#46012f"], ["azul-cielo", "#bcd6eb"], ["rosa", "#f9bddd"],
  ["azul-petroleo", "#50677f"], ["azul-marino", "#082a47"], ["gris", "#787878"],
  ["verde-oliva", "#56684d"], ["verde-botella", "#204128"], ["negro", "#232227"],
]);

export function storefrontSwatch({ frontImage, slug, value }: CatalogColor) {
  const identity = photoIdentity(frontImage, "front");
  if (identity && (!slug || slug === identity.slug)) return swatches[identity.model][identity.slug] ?? value;
  if (slug && frontImage === `/products/camiseta/${slug}/front.webp`) {
    return shirtColors.get(slug) ?? value;
  }
  return hoodieMockupSwatch(frontImage, value);
}

/** Delivery copies have the same framing. An unrecognised managed asset retains its URL. */
export function storefrontPhoto(src: string, side: "front" | "back", size: PhotoSize = 800) {
  const identity = photoIdentity(src, side);
  if (identity) return garmentPhoto(identity.model, identity.slug, side, size);
  if (size === 2000) return src;
  if (isDefinitiveHoodieMockup(src, side)) return src.replace("/definitive/", "/storefront/");
  if (HOODIE_MOCKUPS.some(({ slug }) => src === `/products/camiseta/${slug}/${side}.webp`)) {
    return src.replace("/camiseta/", "/camiseta/storefront/");
  }
  return src;
}

/** Keep the historical name as the persisted colour key and in existing URLs. */
export function storefrontColorName(color: CatalogColor) {
  return color.name === "Gris" && color.slug === "gris" && photoIdentity(color.frontImage, "front")?.model === "18500"
    ? "Gris oscuro" : color.name;
}
