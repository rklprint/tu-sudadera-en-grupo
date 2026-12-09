import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog";
import { canPreviewDesign } from "@/lib/customization-catalog";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { garmentLink } from "./catalog-presentation";
import "./product-preview.css";
import c from "./classic-home.module.css";

/** Both examples use the same square print coordinates as the editor. */
export function GarmentLookbook({ product }: { product: CatalogProduct }) {
  const back = product.colors.find((color) => color.slug === "azul-marino" && color.backImage)
    ?? product.colors.find((color) => color.backImage);
  const front = product.colors.find((color) => color.slug === "granate" && color.frontImage)
    ?? product.colors.find((color) => color.frontImage);
  const design = product.designs?.find((item) =>
    item.id === "x" && item.active && item.view === "back" && item.products.includes(product.slug) && canPreviewDesign(item));
  const maskSource = design?.thumbnail === "/designs/approved/x-thumb.webp"
    ? "/designs/approved/x-cover.webp" : design?.thumbnail || design?.file;
  const mask = maskSource && `url(${JSON.stringify(maskSource)})`;
  const example = new URLSearchParams({ printColor: "Azul claro", designFields: JSON.stringify({ name: "PROMO" }) });
  if (!front && !back) return null;
  return (
    <div className={c.stage} aria-label="Ejemplos de personalización">
      {back?.backImage && (
        <Link prefetch={false} className={`${c.print} ${c.back}`} href={garmentLink(product, back.name, design?.id) + (design ? "&" + example : "")}
          aria-label={`Probar ${product.name.toLowerCase()} en ${back.name.toLowerCase()}${design ? " con X y nombres" : ""}`}>
          <div className={c.sheet}>
            <div className={c.canvas}>
              <Image unoptimized preload fetchPriority="high" decoding="sync" src={storefrontPhoto(back.backImage, "back")} alt={`Espalda en ${back.name.toLowerCase()}`} width={1139} height={1381} />
              {design && <div className="product-preview-artwork" aria-hidden="true" style={{
                position: "absolute", left: design.position.x + "%", top: design.position.y + "%",
                width: design.size.width + "%", height: design.size.height + "%",
              }}>
                {design.preview?.nameField && <svg className="product-preview-back-name" viewBox="0 0 180 42"><text x="90" y="23" textAnchor="middle" dominantBaseline="middle" fill="#9ed8f4" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="33">PROMO</text></svg>}
                <span className="design-artwork">{design.preview?.recolorable
                  ? <span className="design-artwork-tint" style={{ backgroundColor: "#9ed8f4", maskImage: mask, WebkitMaskImage: mask }} />
                  : <Image unoptimized className="design-artwork-source" src={design.thumbnail || design.file} alt="" width={320} height={380} />}</span>
              </div>}
            </div>
          </div>
          <span className={c.caption}>Espalda · {back.name}<b aria-hidden="true">↗</b></span>
        </Link>
      )}
      {front?.frontImage && (
        <Link prefetch={false} className={`${c.print} ${c.front}`} href={garmentLink(product, front.name) + "&side=front&frontType=name&frontText=CLASE"}
          aria-label={`Probar ${product.name.toLowerCase()} en ${front.name.toLowerCase()} con nombre en el pecho`}>
          <div className={c.sheet}>
            <div className={c.canvas}>
              <Image unoptimized src={storefrontPhoto(front.frontImage, "front")} alt={`Frontal en ${front.name.toLowerCase()}`} width={1139} height={1381} />
              <svg viewBox="0 0 220 32" className={c.chest} aria-hidden="true"><text x="110" y="16" dominantBaseline="middle" textAnchor="middle" fill="white" fontWeight="900" fontSize="23" fontFamily="Arial, sans-serif">CLASE</text></svg>
            </div>
          </div>
          <span className={c.caption}>Pecho · {front.name}<b aria-hidden="true">↗</b></span>
        </Link>
      )}
      {design && <Link className={c.galleryLink} href="/disenos">Ver más<br />diseños ↗</Link>}
    </div>
  );
}
