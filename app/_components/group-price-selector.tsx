"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import s from "./group-price-selector.module.css";

type PriceProduct = Pick<CatalogProduct, "slug" | "active" | "name" | "model" | "category" | "priceTiers" | "quoteOnly">;

const currency = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger",
});
const euros = (cents: number) => currency.format(cents / 100);

export function GroupPriceSelector({ products, reference, initialSlug = "", initialQuantity = 25 }: {
  products: readonly PriceProduct[];
  reference: boolean;
  initialSlug?: string;
  initialQuantity?: number;
}) {
  const active = products.filter((p) => p.active);
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [quantityText, setQuantityText] = useState(
    Number.isInteger(initialQuantity) && initialQuantity >= 1 && initialQuantity <= 10000 ? String(initialQuantity) : "25",
  );
  const product = active.find((p) => p.slug === selectedSlug) ?? active.find((p) => p.category === "hoodie") ?? active[0];
  const quantity = Number(quantityText);
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 10000;
  const tier = valid && product?.priceTiers.find((t) => quantity >= t.min && (t.max === null || quantity <= t.max));
  const unitPrice = tier && !product.quoteOnly ? tier.unitPriceCents : null;
  const tierLabel = tier ? tier.label : quantity < 5 ? "1–4" : null;
  const price = useRef<HTMLElement>(null);
  const priceBand = valid && product ? [product.slug, tierLabel, unitPrice].join("/") : null;
  const lastBand = useRef(priceBand);

  useEffect(() => {
    if (!priceBand || priceBand === lastBand.current) return;
    lastBand.current = priceBand;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const highlight = price.current?.animate?.(
      [{ color: "#246786", transform: "translateY(3px)" }, { color: "#0b1830", transform: "none" }],
      { duration: 280, easing: "ease-out" },
    );
    return () => highlight?.cancel();
  }, [priceBand]);

  return (
    <section id="precios" className={s.section} aria-labelledby="group-price-heading">
      <div className={s.layout}>
        <div className={s.intro}>
          <h2 id="group-price-heading">Calculad el precio <em>de vuestro grupo.</em></h2>
          <p>Elegid prenda y cantidad para ver el precio por persona y el total con IVA.</p>
          <ul>
            <li>Estampación en pecho y espalda</li>
            <li>Nombre individual en cada prenda</li>
            <li>Un envío conjunto a Península</li>
          </ul>
        </div>
        {product ? (
          <div className={s.card}>
            <div className={s.garments} role="group" aria-label="Prenda">
              {active.map((item) => (
                <button key={item.slug} type="button" aria-pressed={item.slug === product.slug}
                  onClick={() => setSelectedSlug(item.slug)}>
                  <strong>{item.name}</strong>
                  <span>{item.model}</span>
                </button>
              ))}
            </div>
            <div className={s.quantity}>
              <label htmlFor="group-price-quantity">Cantidad exacta</label>
              <input id="group-price-quantity" type="number" inputMode="numeric" min={1} max={10000} step={1}
                value={quantityText} aria-invalid={!valid} aria-describedby={valid ? undefined : "group-price-error"}
                onChange={(event) => setQuantityText(event.currentTarget.value)} />
            </div>
            <input className={s.slider} type="range" min={1} max={100} step={1}
              aria-label="Ajustar cantidad de prendas" value={valid ? Math.min(quantity, 100) : 1}
              aria-valuetext={valid && quantity >= 100 ? "100 o más prendas" : undefined}
              onChange={(event) => setQuantityText(event.currentTarget.value)} />
            <div className={s.marks} aria-hidden="true"><span>1</span><span>25</span><span>50</span><span>75</span><span>100+</span></div>
            <div className={s.result} role="status" aria-atomic="true">
              {!valid ? <p id="group-price-error">Introduce una cantidad entera entre 1 y 10.000 prendas.</p> : (
                <>
                  <span>{tierLabel ? `Tramo de ${tierLabel} prendas` : `${quantity} prendas`}</span>
                  {unitPrice !== null ? <>
                    <strong ref={price}>{euros(unitPrice)} <small>/ unidad</small></strong>
                    <p>{euros(unitPrice * quantity)} en total · IVA incluido</p>
                  </> : <>
                    <strong ref={price}>A consultar</strong>
                    <p>Os prepararemos un precio para esta cantidad.</p>
                  </>}
                </>
              )}
            </div>
            {valid && <div className={s.actions}>
              <Link prefetch={false} className={unitPrice === null ? s.link : s.cta}
                href={{ pathname: "/personalizador", query: { productSlug: product.slug, quantity } }}>
                Personalizar esta prenda <span aria-hidden="true">↗</span>
              </Link>
              <Link prefetch={false} className={unitPrice === null ? s.cta : s.link}
                href={{ pathname: "/presupuesto", query: { prenda: product.slug, quantity } }}>
                Pedir presupuesto <span aria-hidden="true">↗</span>
              </Link>
            </div>}
            {reference && <p className={s.note}>Tarifas de referencia. Confirmaremos el precio y la disponibilidad en la propuesta.</p>}
          </div>
        ) : <Link className={s.fallback} href="/presupuesto">Consultar modelos disponibles ↗</Link>}
      </div>
    </section>
  );
}
