"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import type { CatalogDesign } from "@/lib/customization-catalog";
import { storefrontColorName } from "@/lib/storefront-photo";
import { ProductPreview } from "./product-preview";
import { demoInk } from "./demo-hoodie";
import styles from "./garment-lookbook.module.css";

const empty = () => {};

/** A local turn leaves the visitor's design untouched until they open Studio. */
export function GarmentLookbook({ product, color, design, href, priority = false }: {
  product: CatalogProduct; color: CatalogColor; design?: CatalogDesign; href?: string; priority?: boolean;
}) {
  const [side, setSide] = useState<"front" | "back">("front");
  const [error, setError] = useState(false);
  const title = storefrontColorName(color);
  const caption = product.name + " en " + title.toLowerCase() + (side === "front" ? ", vista delantera" : ", espalda");
  const photo = <ProductPreview product={product} color={color} design={design} side={side} priority={priority}
    summary="" alt={href ? "" : caption} animateSideChange onLoad={empty} onAssetError={() => setError(true)}
    overlay={{ frontType: "name", frontText: "", backLines: [], printColor: demoInk(color),
      live: { year: "2027", names: "" } }} />;

  return <div className={styles.lookbook} data-hero={priority || undefined}>
    {href ? <Link prefetch={false} aria-label={"Personalizar " + caption.toLowerCase()} className={styles.photo} href={href + "&side=" + side}>
      {photo}
    </Link> : <div className={styles.photo}>{photo}</div>}
    {error && <span className={styles.error} role="status">No se ha podido cargar la vista completa.</span>}
    {color.frontImage && color.backImage && <button type="button" className={styles.turn}
      onClick={() => { setError(false); setSide(side === "front" ? "back" : "front"); }}>
      <RotateCw aria-hidden="true" size={17} />{side === "front" ? "Ver espalda" : "Ver delante"}
    </button>}
  </div>;
}
