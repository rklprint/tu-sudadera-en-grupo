/* eslint-disable @next/next/no-img-element -- These WebPs are sized and optimized for the storefront. */
import Link from "next/link";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import { canPreviewDesign, type CatalogDesign } from "@/lib/customization-catalog";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { supportsLiveDesign } from "@/lib/name-layout";
import { LiveArtwork } from "./live-artwork";
import { garmentLink } from "./catalog-presentation";
import { InspirationViewer } from "./inspiration-viewer";
import { LookbookStage } from "./lookbook-stage";
import c from "./classic-home.module.css";

function exampleDesign(product: CatalogProduct) {
  return product.designs?.find((item) =>
    item.id === "x" && item.active && item.view === "back" && item.products.includes(product.slug) && canPreviewDesign(item));
}

function LookbookPhoto({ color, side, design, ink = "#9ed8f4", priority = false }: {
  color: CatalogColor; side: "front" | "back"; design?: CatalogDesign; ink?: string; priority?: boolean;
}) {
  const src = side === "front" ? color.frontImage : color.backImage;
  if (!src) return null;
  const maskSource = design?.thumbnail || design?.file;
  const mask = maskSource && `url(${JSON.stringify(maskSource)})`;
  return (
    <div className={c.sheet}><div className={c.canvas}>
      <img loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined}
        decoding={priority ? "sync" : "async"} src={storefrontPhoto(src, side)}
        alt={`${side === "front" ? "Frontal" : "Espalda"} en ${color.name.toLowerCase()}`} width={1139} height={1381} />
      {side === "back" && design && <div className={c.artwork} aria-hidden="true" style={{
        position: "absolute", left: design.position.x + "%", top: design.position.y + "%",
        width: design.size.width + "%", height: design.size.height + "%",
      }}>
        {supportsLiveDesign(design.id, design.file)
          ? <LiveArtwork style={design.id} name="PROMO" year="2027" names="" color={ink} />
          : <>
            {design.preview?.nameField && <svg className={c.backName} viewBox="0 0 180 42"><text x="90" y="23" textAnchor="middle" dominantBaseline="middle" fill={ink} fontFamily="Arial, sans-serif" fontWeight="900" fontSize="33">PROMO</text></svg>}
            {design.preview?.recolorable
              ? <span className={c.ink} style={{ backgroundColor: ink, maskImage: mask, WebkitMaskImage: mask }} />
              : <img decoding="async" className={c.source} src={design.thumbnail || design.file} alt="" width={320} height={380} />}
          </>}
      </div>}
      {side === "front" && <svg viewBox="0 0 220 32" className={c.chest} aria-hidden="true"><text x="110" y="16" dominantBaseline="middle" textAnchor="middle" fill={ink} fontWeight="900" fontSize="23" fontFamily="Arial, sans-serif">CLASE</text></svg>}
    </div></div>
  );
}

export function InspirationSpread({ product }: { product: CatalogProduct }) {
  const color = product.colors.find((item) => item.slug === "azul-marino" && item.frontImage && item.backImage)
    ?? product.colors.find((item) => item.frontImage && item.backImage);
  const design = exampleDesign(product);
  if (!color || !design) return null;
  const query = new URLSearchParams({ frontType: "name", frontText: "CLASE", printColor: "Azul claro",
    designFields: JSON.stringify({ name: "PROMO" }) });
  return (
    <InspirationViewer color={color.name} design={design.name} href={garmentLink(product, color.name, design.id) + "&" + query}
      front={<LookbookPhoto color={color} side="front" />}
      back={<LookbookPhoto color={color} side="back" design={design} />} />
  );
}

/** Both examples use the same square print coordinates as the editor. */
export function GarmentLookbook({ product }: { product: CatalogProduct }) {
  const back = product.colors.find((color) => color.slug === "azul-marino" && color.backImage)
    ?? product.colors.find((color) => color.backImage);
  const front = product.colors.find((color) => color.slug === "granate" && color.frontImage)
    ?? product.colors.find((color) => color.frontImage);
  const design = exampleDesign(product);
  const example = new URLSearchParams({ printColor: "Azul claro", designFields: JSON.stringify({ name: "PROMO" }) });
  if (!front && !back) return null;
  return (
    <LookbookStage>
      {back?.backImage && (
        <Link prefetch={false} className={`${c.print} ${c.back}`} href={garmentLink(product, back.name, design?.id) + (design ? "&" + example : "")}
          aria-label={`Probar ${product.name.toLowerCase()} en ${back.name.toLowerCase()}${design ? " con X y nombres" : ""}`}>
          <LookbookPhoto color={back} side="back" design={design} priority />
          <span className={c.caption}>Espalda · {back.name}<b aria-hidden="true">↗</b></span>
        </Link>
      )}
      {front?.frontImage && (
        <Link prefetch={false} className={`${c.print} ${c.front}`} href={garmentLink(product, front.name) + "&side=front&frontType=name&frontText=CLASE"}
          aria-label={`Probar ${product.name.toLowerCase()} en ${front.name.toLowerCase()} con nombre en el pecho`}>
          <LookbookPhoto color={front} side="front" ink="white" priority />
          <span className={c.caption}>Pecho · {front.name}<b aria-hidden="true">↗</b></span>
        </Link>
      )}
      {design && <Link prefetch={false} className={c.galleryLink} href="/disenos">Ver más<br />diseños ↗</Link>}
    </LookbookStage>
  );
}
