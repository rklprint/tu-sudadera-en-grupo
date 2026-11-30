import { HOODIE_MOCKUPS, isDefinitiveHoodieMockup } from "./hoodie-mockups";

/** Delivery copies have the same framing. An unrecognised managed asset retains its URL. */
export function storefrontPhoto(src: string, side: "front" | "back") {
  if (isDefinitiveHoodieMockup(src, side)) return src.replace("/definitive/", "/storefront/");
  if (HOODIE_MOCKUPS.some(({ slug }) => src === `/products/camiseta/${slug}/${side}.webp`)) {
    return src.replace("/camiseta/", "/camiseta/storefront/");
  }
  return src;
}
