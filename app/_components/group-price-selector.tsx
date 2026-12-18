"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { pricingForSelection } from "@/lib/commercial";
import { trackProductEvent } from "@/lib/analytics";
import { nextPrice } from "@/lib/next-price";
import { updateSession, useDesignSession, productChange } from "@/lib/design-session";
import s from "./group-price-selector.module.css";

const currency = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger",
});
const euros = (cents: number) => currency.format(cents / 100);

export function GroupPriceSelector({ products, reference, initialSlug = "", initialQuantity }: {
  products: readonly CatalogProduct[];
  reference: boolean;
  initialSlug?: string;
  initialQuantity?: number;
}) {
  const active = products.filter((p) => p.active);
  const session = useDesignSession();
  const draft = session ?? DEFAULT_DRAFT;
  const [invalidEntry, setInvalidEntry] = useState<string | null>(null);
  const [incompatible, setIncompatible] = useState(false);
  const preset = initialQuantity && Number.isInteger(initialQuantity) && initialQuantity >= 1 && initialQuantity <= 10000 ? initialQuantity : undefined;
  const selectedSlug = session?.productSlug || initialSlug;
  const quantityText = invalidEntry ?? String(session ? session.quantity ?? "" : preset ?? DEFAULT_DRAFT.quantity);
  useEffect(() => {
    if (initialSlug || preset) updateSession({
      ...(products.some(item => item.active && item.slug === initialSlug) ? { productSlug: initialSlug } : {}),
      ...(preset ? { quantity: preset } : {}),
    });
  }, [products, initialSlug, preset]);
  const product = active.find((p) => p.slug === selectedSlug) ?? active.find((p) => p.category === "hoodie") ?? active[0];
  const quantity = Number(quantityText);
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 10000;
  const tier = valid && product?.priceTiers.find((t) => quantity >= t.min && (t.max === null || quantity <= t.max));
  const pricing = valid && product ? pricingForSelection(product, quantity, draft) : null;
  const unitPrice = pricing?.quotedUnitPriceCents ?? null;
  const next = valid && product ? nextPrice(product, quantity, draft) : null;
  const pending = invalidEntry === null && session?.quantity === null;
  const lastQuantity = useRef(preset ?? DEFAULT_DRAFT.quantity ?? 25);
  const interaction = useRef(false);
  function togglePending() {
    if (pending) {
      changeQuantity(String(lastQuantity.current));
      return;
    }
    lastQuantity.current = session?.quantity ?? preset ?? DEFAULT_DRAFT.quantity ?? 25;
    setInvalidEntry(null);
    updateSession({ quantity: null });
    void trackProductEvent("calculator_used", { product_slug: product?.slug, quantity: null });
  }
  function changeQuantity(raw: string) {
    interaction.current = true;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > 10000) { setInvalidEntry(raw); return; }
    setInvalidEntry(null);
    updateSession({ quantity: n });
  }
  function selectProduct(item: CatalogProduct) {
    const patch = productChange(draft, item);
    if (!patch && session) { setIncompatible(true); return; }
    interaction.current = true;
    setIncompatible(false);
    updateSession(patch ?? { productSlug: item.slug });
    void trackProductEvent("producto_selected", { product_slug: item.slug });
  }
  useEffect(() => {
    if (!interaction.current || !valid) return;
    const timer = setTimeout(() => {
      interaction.current = false;
      void trackProductEvent("calculator_used", { product_slug: product?.slug, quantity });
    }, 500);
    return () => clearTimeout(timer);
  }, [product?.slug, quantity, valid]);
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
      { duration: 220, easing: "ease-out" },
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
                  onClick={() => selectProduct(item)}>
                  <strong>{item.name}</strong>
                  <span>{item.model}</span>
                </button>
              ))}
            </div>
            {incompatible && <p role="alert">Este modelo no admite todas las opciones elegidas. Revisa los acabados en el personalizador.</p>}
            <div className={s.quantity}>
              <label htmlFor="group-price-quantity">Cantidad exacta</label>
              <div className={s.stepper}>
              <button type="button" aria-label="Restar una unidad" disabled={!valid || quantity <= 1}
                onClick={() => changeQuantity(String(quantity - 1))}>−</button>
              <input id="group-price-quantity" type="number" inputMode="numeric" min={1} max={10000} step={1}
                value={quantityText} placeholder="—" aria-invalid={!valid && !pending} aria-describedby={valid || pending ? undefined : "group-price-error"}
                onChange={(event) => changeQuantity(event.currentTarget.value)} />
              <button type="button" aria-label="Sumar una unidad" disabled={quantity >= 10000}
                onClick={() => changeQuantity(String(valid ? quantity + 1 : 1))}>+</button>
              </div>
            </div>
            <input className={s.slider} type="range" min={1} max={100} step={1}
              aria-label="Ajustar cantidad de prendas" value={valid ? Math.min(quantity, 100) : 1}
              aria-valuetext={valid && quantity >= 100 ? "100 o más prendas" : undefined}
              onChange={(event) => changeQuantity(event.currentTarget.value)} />
            <div className={s.marks} aria-hidden="true"><span>1</span><span>25</span><span>50</span><span>75</span><span>100+</span></div>
            <button type="button" className={s.unknown} onClick={togglePending}>
              {pending ? "Volver a la cantidad anterior" : "Aún no sé la cantidad"}
            </button>
            <div className={s.result} role="status" aria-atomic="true">
              {pending ? <p>Cantidad por confirmar. Introduce una estimación para ver el precio.</p> :
                !valid ? <p id="group-price-error">Introduce una cantidad entera entre 1 y 10.000 prendas.</p> : (
                <>
                  <span key={priceBand}>{tierLabel ? `Tramo de ${tierLabel} prendas` : `${quantity} prendas`}</span>
                  {unitPrice !== null ? <>
                    <strong ref={price}>{euros(unitPrice)} <small>/ unidad</small></strong>
                    <p key={quantity} className={s.total}>{euros(unitPrice * quantity)} en total · IVA incluido</p>
                    {!!pricing?.commonExtrasCents && <p>Incluye {euros(pricing.commonExtrasCents)} de extras por prenda.</p>}
                    {next && <p className={s.next}>Con {next.next} prendas, {euros(next.newUnit)} por persona.{next.difference > 0 && <strong> Ahorráis {euros(next.difference)} en el total del grupo.</strong>}</p>}
                  </> : <>
                    <strong ref={price}>A consultar</strong>
                    <p>{pricing?.customPricingRequired ? "El acabado elegido requiere una valoración." : "Os prepararemos un precio para esta cantidad."}</p>
                  </>}
                </>
              )}
            </div>
            {(valid || pending) && <div className={s.actions}>
              <Link prefetch={false} className={unitPrice === null ? s.link : s.cta}
                href={{ pathname: "/personalizador", query: {
                  productSlug: product.slug, quantity: pending ? "pending" : quantity,
                  ...(session && session.rendering !== "reference" ? { designStyle: session.designStyle, color: session.color } : {}),
                } }}>
                Personalizar esta prenda <span aria-hidden="true">↗</span>
              </Link>
              <Link prefetch={false} className={unitPrice === null ? s.cta : s.link}
                href={{ pathname: "/presupuesto", query: { prenda: product.slug, quantity: pending ? "pending" : quantity } }}>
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
