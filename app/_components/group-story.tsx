"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { trackProductEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import type { CatalogProduct } from "@/lib/catalog";
import { pricingForSelection } from "@/lib/commercial";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { updateSession, useDesignSession, useInkChosen, useQuantityChosen } from "@/lib/design-session";
import { BearMark } from "./bear-mark";
import { DemoHoodie, DemoPalette, demoColors, demoDesign, demoInk, demoLink } from "./demo-hoodie";
import home from "./premium-home.module.css";
import s from "./group-story.module.css";

const chapters = [
  ["Todo empieza", "en el grupo."],
  ["Vuestra idea", "cobra vida."],
  ["Hacemos", "cuentas."],
  ["Ahora os toca", "a vosotros."],
];

const euros = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger",
});

// One scroll position controls both columns. No wheel/touch interception,
// timers advancing scenes, or independent state for the speech bubbles.
function useStoryProgress() {
  const section = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const root = section.current;
    const frame = viewport.current;
    if (!root || !frame || !window.IntersectionObserver) return;
    const visited = new Set<number>();
    let raf = 0;
    let active = false;
    let last = -1;
    function draw() {
      raf = 0;
      if (!active || !root || !frame) return;
      const rect = root.getBoundingClientRect();
      let next = 0;
      if (getComputedStyle(frame).position === "sticky") {
        const travel = Math.max(1, rect.height - frame.offsetHeight);
        const t = Math.max(0, Math.min(1, -rect.top / travel));
        next = Math.round(t * (chapters.length - 1));
      } else {
        const center = window.innerHeight * .5;
        frame.querySelectorAll("article").forEach((panel, index) => {
          if (panel.getBoundingClientRect().top <= center) next = index;
        });
      }
      if (last !== next) {
        setChapter(next);
        last = next;
      }
      if (rect.top <= window.innerHeight * .65 && rect.bottom >= window.innerHeight * .35 && !visited.has(next)) {
        visited.add(next);
        void trackProductEvent("story_step", { step: next + 1 });
      }
    }
    function schedule() {
      if (active && !raf) raf = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    });
    observer.observe(root);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      motion.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function jump(index: number) {
    const root = section.current;
    const frame = viewport.current;
    if (!root || !frame) return;
    const travel = root.offsetHeight - frame.offsetHeight;
    window.scrollBy({ top: root.getBoundingClientRect().top + travel * index / (chapters.length - 1), behavior: "instant" });
  }
  return { section, viewport, chapter, jump };
}

function Bubble({ by, children }: { by: string; children: ReactNode }) {
  return (
    <div className={s.bubble} data-reply={by === "TSG" || undefined}>
      <strong>{by}</strong>
      {children}
    </div>
  );
}

function StoryPrice({ product, reference }: { product: CatalogProduct; reference: boolean }) {
  const draft = useDesignSession();
  const chosen = useQuantityChosen();
  const [invalidEntry, setInvalidEntry] = useState<string | null>(null);
  const quantity = chosen && draft ? draft.quantity : 31;
  const amount = invalidEntry ?? String(quantity ?? "");
  const price = quantity && invalidEntry === null ? pricingForSelection(product, quantity, draft ?? DEFAULT_DRAFT) : null;
  const unit = price?.quotedUnitPriceCents;

  function setAmount(raw: string) {
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > 10000) {
      setInvalidEntry(raw);
      return;
    }
    setInvalidEntry(null);
    updateSession({ quantity: n });
    void trackProductEvent("calculator_used", { quantity: n, product_slug: product.slug });
  }

  return (
    <>
      <Bubble by="Lucía">{quantity ? `Al final somos ${quantity}. ¿A cuánto salimos?` : "Aún no sabemos cuántos somos. ¿Podemos probar?"}</Bubble>
      <Bubble by="TSG">Podéis calcularlo aquí mismo.</Bubble>
      <div className={s.bill}>
        <label htmlFor="story-quantity">{product.name} · Unidades</label>
        <div className={s.stepper}>
          <button type="button" aria-label="Quitar una prenda" disabled={(quantity ?? 1) <= 1}
            onClick={() => setAmount(String((quantity ?? 1) - 1))}>−</button>
          <input id="story-quantity" type="number" inputMode="numeric" min="1" max="10000" step="1"
            value={amount} aria-invalid={invalidEntry !== null} placeholder="—"
            onChange={(event) => setAmount(event.currentTarget.value)}
            onBlur={() => setInvalidEntry(null)} />
          <button type="button" aria-label="Añadir una prenda" disabled={(quantity ?? 0) >= 10000}
            onClick={() => setAmount(String((quantity ?? 0) + 1))}>+</button>
        </div>
        <div role="status" aria-atomic="true">
          {invalidEntry !== null ? "Escribe un número entero entre 1 y 10.000." : !quantity
            ? "Cantidad por confirmar" : unit == null ? "Presupuesto a medida" : <>
              <strong>{euros.format(unit / 100)} <span>por persona</span></strong>
              <p>{euros.format(unit * quantity / 100)} en total · IVA incluido</p>
              {!!price?.commonExtrasCents && <small>Incluye los extras seleccionados</small>}
            </>}
        </div>
        {reference && <small>Tarifa de referencia</small>}
      </div>
    </>
  );
}

export function GroupStory({ products, reference }: { products: readonly CatalogProduct[]; reference: boolean }) {
  const { section, viewport, chapter, jump } = useStoryProgress();
  const draft = useDesignSession();
  const customInk = useInkChosen() ? draft?.printColor : undefined;
  const chosen = useQuantityChosen();
  const product = products.find((item) => item.slug === draft?.productSlug)
    ?? products.find((item) => item.category === "hoodie") ?? products[0];
  const colors = demoColors(product);
  const selected = colors.find((item) => item.name === draft?.color) ?? colors[0];
  const garment = product?.category === "tshirt" ? "camiseta" : "sudadera";
  const nameDesign = demoDesign(product);
  const preview = product && selected && <div className={s.sample}>
    <DemoHoodie product={product} color={selected} customInk={customInk} />
    {nameDesign && <span>Nombres de ejemplo</span>}
  </div>;
  const href = demoLink(product, selected, "back", customInk);
  const steps = [
    <>
      <Bubble by="Lucía">¿Y si hacemos una {garment} para la graduación? 👀</Bubble>
      <Bubble by="Pablo">¡Con los nombres de toda la clase detrás!</Bubble>
      <Bubble by="Marta">Esperad, mirad esto.</Bubble>
      {preview}
    </>,
    <>
      <Bubble by="Pablo">{nameDesign ? "¿Y si hacemos el 27 con nuestros nombres?" : "¿Y si probamos otro color?"}</Bubble>
      {selected && <Bubble by="Lucía">En {selected.name.toLowerCase()} puede quedar increíble.</Bubble>}
      <Bubble by="TSG">Probad estos colores.</Bubble>
      {preview}
      {selected && <DemoPalette colors={colors} selected={selected} label="Color en la conversación"
        onSelect={(color) => {
          updateSession({ color: color.name }, demoInk(color));
          void trackProductEvent("color_selected", { color: color.name, product_slug: product.slug });
        }} />}
    </>,
    product ? <StoryPrice product={product} reference={reference} /> : <Bubble by="TSG">Consultad los modelos disponibles con nuestro equipo.</Bubble>,
    <>
      <Bubble by="TSG">Lo organizamos contigo.</Bubble>
      <ol className={s.order}>
        <li>Revisáis la maqueta.</li>
        <li>Confirmáis cantidades y tallas.</li>
        <li>Aprobáis el diseño y el precio.</li>
        <li>Completáis el pago acordado.</li>
        <li>Producimos y enviamos el pedido.</li>
      </ol>
      <p className={s.delivery}>{BRAND.delivery}</p>
      <Link prefetch={false} href={!chosen && product && selected ? href + "&quantity=31" : href} className={home.primary}>
        Diseñad vuestra {garment} <span aria-hidden="true">↗</span>
      </Link>
    </>,
  ];

  return (
    <section id="como-funciona" className={s.story} data-step={chapter + 1} ref={section} aria-label="Cómo funciona un pedido">
      <div className={s.viewport} ref={viewport}>
        <div className={s.content}>
          <div className={s.bar}>
            <h2>Del chat a la espalda</h2>
            <div className={s.progress} role="group" aria-label="Escenas de la conversación">
              {chapters.map(([a, b], i) => <button key={a} type="button" aria-label={`Escena ${i + 1}. ${a} ${b}`}
                aria-current={i === chapter ? "step" : undefined} onClick={() => jump(i)}>{i + 1}</button>)}
            </div>
            <Link prefetch={false} href="#inspiracion">Saltar historia ↓</Link>
          </div>
          <div className={s.panels}>
            {chapters.map(([a, b], i) => (
              <article key={a} data-active={chapter === i || undefined}>
                <div className={s.text}>
                  <span className={s.count}>0{i + 1} / 04</span>
                  <h3>{a} <em>{b}</em></h3>
                </div>
                <div className={s.chat}>
                  <div className={s.status}>
                    <BearMark />
                    <div><strong>Promo 27 🎓</strong><small>Conversación de ejemplo</small></div>
                  </div>
                  <div className={s.thread}>
                    {steps[i]}
                    {i === 0 && <span className={s.typing} aria-hidden="true"><i /><i /><i /></span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
