import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog";
import { BRAND } from "@/lib/brand";
import { DEFAULT_EXTRAS, type CatalogDesign } from "@/lib/customization-catalog";
import { hoodieMockupSwatch } from "@/lib/hoodie-mockups";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { fromPrice } from "@/lib/public-catalog";
import { SizeGuide } from "./size-guide";
import s from "./launch.module.css";

const currency = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const euros = (cents: number) => currency.format(cents / 100);

export function garmentLink(product: CatalogProduct, color?: string, design?: string) {
  const query = new URLSearchParams({ productSlug: product.slug });
  if (color) query.set("color", color);
  if (design) query.set("designStyle", design);
  return `/personalizador?${query}`;
}

export function coverColor(product: CatalogProduct) {
  return product.colors.find((c) => c.name === "Azul cielo" && c.frontImage)
    ?? product.colors.find((c) => c.frontImage);
}

export function GarmentCard({ product }: { product: CatalogProduct }) {
  const color = coverColor(product);
  const price = fromPrice(product);
  const hoodie = product.category === "hoodie";
  const item = hoodie ? "sudadera" : "camiseta";
  return (
    <article className={s.productCard}>
      {color?.frontImage && (
        <Link className={s.productPhoto} href={garmentLink(product, color.name)}>
          <Image unoptimized src={storefrontPhoto(color.frontImage, "front")} alt={`${product.name} en ${color.name.toLowerCase()}`}
            width={hoodie ? 1139 : 2000} height={hoodie ? 1381 : 2000} sizes="(max-width:640px) 92vw, 540px" />
        </Link>
      )}
      <div className={s.productInfo}>
        <header>
          <div><span className={s.eyebrow}>{product.model}</span><h3>{product.name}</h3></div>
          <span className={s.price}>
            {price?.unitPriceCents != null ? `Desde ${euros(price.unitPriceCents)}` : "A consultar"}
            {price && <small>{price.label} prendas · IVA incl.</small>}
          </span>
        </header>
        {product.colors.length > 0 && <div className={s.swatches} aria-label={`Colores de ${product.model}`}>
          {product.colors.map((variant) => (
            <Link prefetch={false} key={variant.name} href={garmentLink(product, variant.name)}
              aria-label={`Probar ${item} en ${variant.name.toLowerCase()}`} title={variant.name}>
              <i style={{ backgroundColor: hoodieMockupSwatch(variant.frontImage, variant.value) }} />
            </Link>
          ))}
        </div>}
        <p className={s.muted}>{product.sizes.length > 0 && `Tallas ${product.sizes.join(", ")}. `}Incluye estampación en pecho y espalda y nombre individual.</p>
        <Link className={s.button} href={garmentLink(product, color?.name)}>Personalizar {item} ↗</Link>
        <Link href={hoodie ? "/sudaderas-personalizadas#tarifas" : "/camisetas-personalizadas#tarifas"}>Ver precios por cantidad y guía de tallas</Link>
      </div>
    </article>
  );
}

export function GarmentDetails({ product, reference }: { product: CatalogProduct; reference: boolean }) {
  const extras = (product.extras ?? DEFAULT_EXTRAS).filter((e) => e.active && e.products.includes(product.slug));
  const positions = { front: "pecho", back: "espalda", sleeve: "manga", other: "otra zona" };
  return (
    <section id="tarifas" className={`${s.section} ${s.wrap} ${s.specs}`}>
      <div>
        <span className={s.eyebrow}>{product.model}</span>
        <h2>Precios y tallas</h2>
        <p>{BRAND.inclusions}</p>
        <p><strong>Plazo habitual</strong><br />{BRAND.delivery}</p>
      </div>
      <div className={s.specPanels}>
        {product.quoteOnly || !product.priceTiers.length
          ? <p>Preparamos un presupuesto según la cantidad y los acabados.</p>
          : <table className={s.table}>
            <caption>Precio por prenda según el tamaño del grupo</caption>
            <thead><tr><th scope="col">Unidades</th><th scope="col">Precio con IVA</th></tr></thead>
            <tbody>{product.priceTiers.map((tier) => <tr key={tier.min}>
              <th scope="row">{tier.label}</th><td>{tier.unitPriceCents == null ? "A consultar" : euros(tier.unitPriceCents)}</td>
            </tr>)}</tbody>
          </table>}
        {reference && <p className={s.muted}>Tarifas de referencia. Confirmaremos el importe al preparar vuestra propuesta.</p>}
        {extras.length > 0 && <details className={s.extraList}>
          <summary>Acabados con suplemento</summary>
          <dl>{extras.map((extra) => <div key={extra.id}>
            <dt>{extra.name} · {positions[extra.position]}</dt>
            <dd>{extra.priceCents == null ? "A consultar" : `+${euros(extra.priceCents)} ${extra.perGarment ? "por prenda" : "por pedido"}`}</dd>
          </div>)}</dl>
        </details>}
        <SizeGuide model={product.model} sizes={product.sizes} />
      </div>
    </section>
  );
}

export function DesignGallery({ products, limit }: { products: readonly CatalogProduct[]; limit?: number }) {
  const entries = new Map<string, { design: CatalogDesign; product: CatalogProduct }>();
  for (const product of products) {
    if (!product.active) continue;
    for (const design of product.designs ?? []) {
      if (design.active && design.products.includes(product.slug) && !entries.has(design.id)) {
        entries.set(design.id, { design, product });
      }
    }
  }
  if (!entries.size) return <p>Cuéntanos qué queréis estampar y prepararemos una propuesta para el grupo.</p>;
  const visible = Array.from(entries.values()).sort((a, b) => a.design.order - b.design.order).slice(0, limit);
  return (
    <div className={s.designGrid}>{visible.map(({ design, product }) => (
      <Link prefetch={false} className={s.designCard} key={design.id} href={garmentLink(product, coverColor(product)?.name, design.id)}>
        <div className={s.designPrint} data-monochrome={design.preview?.recolorable || undefined}>
          <Image unoptimized src={design.thumbnail || design.file} alt="" width={350} height={350} />
        </div>
        <span>{design.name}<span aria-hidden="true">↗</span></span>
        <small>{design.personalizable ? "Personalizar plantilla" : "Probar ilustración"}</small>
      </Link>
    ))}</div>
  );
}
