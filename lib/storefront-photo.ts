import { HOODIE_MOCKUPS, hoodieMockupSwatch, isDefinitiveHoodieMockup } from "./hoodie-mockups";
import type { CatalogColor } from "./catalog";

// Sampled from the centre of each shirt. Keep the saved catalog values intact.
const shirtColors = new Map([
  ["granate", "#46012f"], ["azul-cielo", "#bcd6eb"], ["rosa", "#f9bddd"],
  ["azul-petroleo", "#50677f"], ["azul-marino", "#082a47"], ["gris", "#787878"],
  ["verde-oliva", "#56684d"], ["verde-botella", "#204128"], ["negro", "#232227"],
]);

export function storefrontSwatch({ frontImage, slug, value }: CatalogColor) {
  if (slug && frontImage === `/products/camiseta/${slug}/front.webp`) {
    return shirtColors.get(slug) ?? value;
  }
  return hoodieMockupSwatch(frontImage, value);
}

/** Delivery copies have the same framing. An unrecognised managed asset retains its URL. */
export function storefrontPhoto(src: string, side: "front" | "back") {
  if (isDefinitiveHoodieMockup(src, side)) return src.replace("/definitive/", "/storefront/");
  if (HOODIE_MOCKUPS.some(({ slug }) => src === `/products/camiseta/${slug}/${side}.webp`)) {
    return src.replace("/camiseta/", "/camiseta/storefront/");
  }
  return src;
}
