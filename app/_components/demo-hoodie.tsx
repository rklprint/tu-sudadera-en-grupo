"use client";

/* eslint-disable @next/next/no-img-element -- Calibrated storefront WebPs have their own dimensions and framing. */
import { memo, useEffect, useState } from "react";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import { isDefinitiveHoodieMockup } from "@/lib/hoodie-mockups";
import { supportsLiveDesign } from "@/lib/name-layout";
import { storefrontPhoto, storefrontSwatch } from "@/lib/storefront-photo";
import { LiveArtwork } from "./live-artwork";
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

export function demoLink(product?: CatalogProduct, color?: CatalogColor, side: Face = "back", customInk?: string) {
  if (!product || !color) return "/personalizador";
  const params = new URLSearchParams({ productSlug: product.slug, color: color.name, side });
  if (demoDesign(product)) params.set("designStyle", "number27");
  if (!customInk && demoInk(color) !== "#ffffff") params.set("printColor", demoInk(color));
  return "/personalizador?" + params;
}

// The supplied photos have white margins. Shoulders, cuffs and hood height
// vary slightly between the back views. Never crop an unrecognised photo.
function silhouette(side: Face, slug?: string) {
  if (side === "front") return "hoodie-front";
  if (slug === "azul-petroleo") return "hoodie-petrol";
  if (slug === "verde-oliva" || slug === "verde-botella") return "hoodie-green";
  if (slug === "rosa" || slug === "azul-cielo") return "hoodie-pastel";
  return "hoodie-back";
}

export function HoodieSilhouettes() {
  const seam = "C224 309 200 321 193 329 C166 364 122 531 98 612 Q67 739 69 801 L74 807 L72 843 L128 850 L148 818 Q166 798 206 711 L216 820 L226 864 Q370 847 559 864 L565 825 L579 732 Q602 773 622 819 L641 850 L710 841 L706 807 L709 801 Q701 714 668 591 C637 476 608 367 585 333 C577 323 547 312 514 296";
  return (
    <svg aria-hidden="true" width="0" height="0" className={c.contours}>
      <defs>
        <clipPath id="hoodie-back" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001282051 .001057082)" d={`M263 294 ${seam} L515 284 L494 230 Q382 218 287 230 L265 283 Z`} />
        </clipPath>
        <clipPath id="hoodie-pastel" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001282051 .001057082)" d={`M264 300 ${seam} L521 284 L504 244 Q382 237 277 244 L260 283 Z`} />
        </clipPath>
        <clipPath id="hoodie-green" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001282051 .001057082) translate(0 -23)" d={`M267 296 ${seam} L514 282 L492 220 Q382 208 293 220 L266 283 Z`} />
        </clipPath>
        <clipPath id="hoodie-petrol" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001282051 .001057082)" d="M265 279 Q202 305 193 319 C145 387 50 705 59 774 L65 790 L61 818 L124 825 L145 796 L203 682 L218 802 L226 840 Q387 827 559 840 L566 798 L577 694 L632 803 L653 826 L720 816 L718 788 L722 772 C725 717 641 380 587 318 Q570 299 515 276 L501 225 Q383 212 281 225 Z" />
        </clipPath>
        <clipPath id="hoodie-front" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001282051 .001057082)" d={`M270 292 ${seam} L509 287 L512 279 Q502 270 494 233 Q488 210 471 210 Q399 202 312 210 Q292 211 289 219 Q279 263 267 281 Z`} />
        </clipPath>
      </defs>
    </svg>
  );
}

export const DemoHoodie = memo(function DemoHoodie({ product, color, side = "back", priority = false, customInk }: {
  product: CatalogProduct; color: CatalogColor; side?: Face; priority?: boolean; customInk?: string;
}) {
  const original = (side === "front" ? color.frontImage : color.backImage) || "";
  const requested = storefrontPhoto(original, side);
  const [shown, setShown] = useState({ original, src: requested, side, color });
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!requested || requested === shown.src) return;
    let active = true;
    const image = new Image();
    image.src = requested;
    image.decode().then(() => {
      if (active) {
        setFailed("");
        setShown({ original, src: requested, side, color });
      }
    }).catch(() => { if (active) setFailed(requested); });
    return () => { active = false; };
  }, [original, requested, shown.src, color, side]);

  const calibrated = isDefinitiveHoodieMockup(shown.original, shown.side);
  const design = shown.side === "back" && demoDesign(product);
  const ink = customInk || demoInk(shown.color);
  const sideLabel = shown.side === "back" ? "espalda" : "pecho";
  return (
    <div className={c.garment} data-cut={calibrated || undefined}>
      {shown.src && shown.src !== failed && <div key={shown.src} className={c.photo} data-face={shown.side}>
        <img src={shown.src} alt={`${product.model} en ${shown.color.name.toLowerCase()} · ${sideLabel}${design ? " con el número 27" : ""}`}
          style={calibrated ? { clipPath: `url(#${silhouette(shown.side, shown.color.slug)})` } : undefined}
          width={780} height={946} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
          decoding="async" onError={() => setFailed(shown.src)} />
        {design && <div aria-hidden="true" className={c.artwork} style={{
          left: design.position.x + "%", top: design.position.y + "%",
          width: design.size.width + "%", height: design.size.height + "%",
        }}>
          <LiveArtwork style={design.id} name="LUCÍA" year="2027" names="" color={ink} />
        </div>}
        {shown.side === "front" && <svg viewBox="0 0 300 32" className={c.chest} aria-hidden="true">
          <text x="150" y="16" dominantBaseline="middle" textAnchor="middle" fill={ink}
            fontWeight="800" fontSize="18" fontFamily="Arial, sans-serif">37°53′N 4°46′W</text>
        </svg>}
      </div>}
      {failed === requested && <span className={c.noPhoto} role="status">Foto de {color.name.toLowerCase()} pendiente</span>}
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
          aria-pressed={color === selected} aria-label={color.name} title={color.name}>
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
          {extra.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
        </select>
      </label>}
    </div>
  );
}
