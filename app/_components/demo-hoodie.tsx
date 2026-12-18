"use client";

import { memo } from "react";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import type { CatalogDesign } from "@/lib/customization-catalog";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { supportsLiveDesign } from "@/lib/name-layout";
import { storefrontColorName, storefrontSwatch } from "@/lib/storefront-photo";
import { ProductPreview } from "./product-preview";
import c from "./premium-home.module.css";

export type Face = "front" | "back";
const topColors = ["azul-marino", "granate", "azul-cielo", "verde-botella"];

export function demoColors(product?: CatalogProduct) {
  const available = product?.colors.filter((item) => item.frontImage && item.backImage) ?? [];
  const rank = (color: CatalogColor) => {
    const index = topColors.indexOf(color.slug || "");
    return index === -1 ? topColors.length : index;
  };
  return available.sort((a, b) => rank(a) - rank(b));
}

export function demoDesign(product?: CatalogProduct) {
  return product?.designs?.find((d) => d.id === "number27" && d.active && d.view === "back"
    && d.products.includes(product.slug) && supportsLiveDesign(d.id, d.file));
}

export function demoInk(color: CatalogColor) {
  return color.slug === "rosa" || color.slug === "azul-cielo" ? "#17191d" : "#ffffff";
}

export function demoLink(product?: CatalogProduct, color?: CatalogColor, side: Face = "back", customInk?: string,
  design = demoDesign(product), frontText?: string) {
  if (!product || !color) return "/personalizador";
  const params = new URLSearchParams({ productSlug: product.slug, color: color.name, side, escena: "1" });
  if (design?.active && design.products.includes(product.slug)) params.set("designStyle", design.id);
  if (!customInk) params.set("printColor", demoInk(color));
  if (side === "front" && frontText) {
    params.set("frontType", "coordinates");
    params.set("frontText", frontText);
  }
  return "/personalizador?" + params;
}

export const DemoHoodie = memo(function DemoHoodie({
  product, color, side = "back", priority = false, customInk, design = demoDesign(product),
  name = "LUCÍA", year = "2027", names = "", frontText = DEFAULT_DRAFT.frontText, onReady, onAssetError,
}: {
  product: CatalogProduct; color: CatalogColor; side?: Face; priority?: boolean; customInk?: string;
  design?: CatalogDesign; name?: string; year?: string; names?: string; frontText?: string;
  onReady?: () => void; onAssetError?: () => void;
}) {
  const title = storefrontColorName(color).toLocaleLowerCase("es");
  const detail = side === "front" ? "pecho" : `espalda${design ? " con " + design.name : ""}`;
  return (
    <div className={c.garment}>
      <ProductPreview product={product} color={color} side={side} design={design}
        priority={priority} eager={Boolean(onReady)} animateSideChange
        alt={`${product.model} en ${title} · ${detail}`} summary="Maqueta de ejemplo"
        overlay={{ frontType: "coordinates", frontText, printColor: customInk || demoInk(color),
          backName: name, backLines: [], live: { year, names } }}
        onLoad={onReady || (() => {})} onAssetError={onAssetError || (() => {})} />
    </div>
  );
});

export function DemoPalette({ colors, selected, onSelect, label }: {
  colors: CatalogColor[]; selected: CatalogColor; onSelect: (color: CatalogColor) => void; label: string;
}) {
  const fixed = colors.slice(0, 4);
  const extra = colors.slice(4);
  const otherSelected = extra.includes(selected);
  return (
    <div role="group" aria-label={label} className={c.palette}>
      {fixed.map((color) => (
        <button type="button" key={color.name} onClick={() => onSelect(color)}
          aria-pressed={color === selected} aria-label={storefrontColorName(color)} title={storefrontColorName(color)}>
          <span style={{ backgroundColor: storefrontSwatch(color) }} />
        </button>
      ))}
      {!!extra.length && <label className={c.moreColors} data-selected={otherSelected || undefined}>
        <span aria-hidden="true" style={otherSelected ? { backgroundColor: storefrontSwatch(selected) } : undefined}>
          {!otherSelected && `+${extra.length}`}
        </span>
        <select aria-label="Más colores" value={otherSelected ? selected.name : ""}
          onChange={(event) => {
            const color = colors.find((item) => item.name === event.currentTarget.value);
            if (color) onSelect(color);
          }}>
          <option value="" disabled>Más colores</option>
          {extra.map((item) => <option key={item.name} value={item.name}>{storefrontColorName(item)}</option>)}
        </select>
      </label>}
    </div>
  );
}
