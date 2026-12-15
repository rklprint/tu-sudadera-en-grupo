import Link from "next/link";
import { Breadcrumbs } from "../_components/breadcrumbs";
import { GroupPriceSelector } from "../_components/group-price-selector";
import { LaunchFooter, LaunchHeader } from "../_components/launch-shell";
import { BRAND } from "@/lib/brand";
import { unitPriceForQuantity } from "@/lib/catalog";
import { publicCatalog } from "@/lib/public-catalog";
import { createPageMetadata } from "@/lib/site";
import s from "../_components/launch.module.css";
import p from "./prices.module.css";

export const dynamic = "force-dynamic";
export const metadata = createPageMetadata({
  title: "Precios de sudaderas y camisetas por cantidad",
  description: "Compara cuánto cuesta una sudadera o camiseta personalizada según las unidades de vuestro grupo. Consulta los tramos con IVA y calcula el importe total.",
  path: "/precios",
});

const money = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger",
});

export default async function PricesPage({ searchParams }: {
  searchParams: Promise<{ productSlug?: string; quantity?: string }>;
}) {
  const [{ products, reference }, query] = await Promise.all([publicCatalog(), searchParams]);
  const active = products.filter(product => product.active);
  // Split wherever any model changes price, even when their tiers differ.
  const boundaries = new Set([1]);
  for (const product of active) {
    if (product.quoteOnly) continue;
    for (const tier of product.priceTiers) {
      boundaries.add(tier.min);
      if (tier.max !== null) boundaries.add(tier.max + 1);
    }
  }
  const starts = Array.from(boundaries).sort((a, b) => a - b);
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido">
        <div className={s.wrap}>
          <Breadcrumbs items={[{ name: "Precios", path: "/precios" }]} />
          <div className={p.comparison}>
            <header className={p.intro}>
              <h1>Precios de sudaderas y camisetas <em>para grupos.</em></h1>
              <p>Buscad el tamaño de vuestro grupo en la tabla para ver cuánto paga cada persona. El precio base incluye IVA, nombre individual, estampación en pecho y espalda y un envío conjunto a Península.</p>
              <a className={s.button} href="#precios">Calcular el total de mi grupo ↓</a>
            </header>
            {active.length > 0 ? <div className={p.sheet}>
              <div className={p.scroll}>
                <table>
                  <caption>Precio por prenda, IVA incluido</caption>
                  <thead><tr><th scope="col">Unidades</th>{active.map(product =>
                    <th scope="col" key={product.slug}>{product.name}<small>{product.model}</small></th>
                  )}</tr></thead>
                  <tbody>{starts.map((start, index) => {
                    const next = starts[index + 1];
                    const range = next === undefined ? `${start} o más` : next === start + 1 ? start : `${start}–${next - 1}`;
                    return <tr key={start}><th scope="row">{range}</th>{active.map(product => {
                      const cents = product.quoteOnly ? null : unitPriceForQuantity(start, product.priceTiers);
                      return <td key={product.slug}>{cents === null ? "A consultar" : money.format(cents / 100)}</td>;
                    })}</tr>;
                  })}</tbody>
                </table>
              </div>
              {reference && <p className={s.muted}>Tarifas de referencia. Confirmaremos el importe y la disponibilidad en la propuesta.</p>}
            </div> : <Link className={s.secondary} href="/presupuesto">Consultar modelos disponibles ↗</Link>}
          </div>
        </div>
        <GroupPriceSelector key={JSON.stringify([query.productSlug, query.quantity])}
          initialSlug={query.productSlug} initialQuantity={Number(query.quantity)}
          products={active.map(({ slug, active, category, name, model, quoteOnly, priceTiers }) =>
          ({ slug, active, category, name, model, quoteOnly, priceTiers }))} reference={reference} />
        <section className={`${s.wrap} ${p.conditions}`} aria-labelledby="final-price">
          <h2 id="final-price">Qué puede cambiar el presupuesto</h2>
          <div>
            <h3>Acabados y entrega</h3>
            <p>El bordado, los detalles de manga y los envíos a varias direcciones pueden añadir un suplemento. Consultad los acabados disponibles en las fichas de <Link href="/sudaderas-personalizadas#tarifas">sudaderas</Link> y <Link href="/camisetas-personalizadas#tarifas">camisetas</Link>.</p>
            <h3>Fecha del pedido</h3>
            <p>El plazo habitual es de {BRAND.delivery} Si tenéis fecha de graduación, viaje o fiesta, incluidla al <Link href="/presupuesto">pedir presupuesto</Link>.</p>
          </div>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
