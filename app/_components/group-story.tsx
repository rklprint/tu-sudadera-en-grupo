"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { trackProductEvent } from "@/lib/analytics";
import { storefrontColorName } from "@/lib/storefront-photo";
import { BRAND } from "@/lib/brand";
import type { CatalogProduct } from "@/lib/catalog";
import { pricingForSelection } from "@/lib/commercial";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { updateSession, useDesignSession, useInkChosen, useQuantityChosen } from "@/lib/design-session";
import { BearMark } from "./bear-mark";
import { DemoHoodie, DemoPalette, demoColors, demoDesign, demoInk } from "./demo-hoodie";
import home from "./premium-home.module.css";
import s from "./group-story.module.css";

const chapters = [
  ["La", "idea.", "Todo empieza con una pregunta en el grupo. La primera propuesta ya está sobre la mesa."],
  ["La", "nuestra.", "Elegid el color y mirad cómo se reparten los nombres dentro del diseño."],
  ["Las", "cuentas.", "Cambiad la cantidad para saber cuánto pone cada uno y cuánto paga el grupo."],
  ["El", "pedido.", "Revisad juntos el diseño antes de dar el visto bueno. Después, nos encargamos del resto."],
];

const euros = new Intl.NumberFormat("es-ES", {
  style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger",
});
const exampleQuantity = 35;

// A single conversation moves behind the fixed phone header. Its offset is
// the measured end of the current chapter, so it is reversible even after a
// font swap, a resize or an extra line in the price. No nested scroll area.
function useStoryProgress() {
  const section = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const root = section.current;
    const frame = viewport.current;
    const list = thread.current;
    const clip = list?.parentElement;
    if (!root || !frame || !list || !clip) return;
    const panels = Array.from(list.children) as HTMLElement[];
    const headings = Array.from(frame.querySelectorAll("article"));
    const visited = new Set<number>();
    let raf = 0;
    let active = !window.IntersectionObserver;
    let last = -1;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const draw = () => {
      raf = 0;
      const moving = active && !document.hidden;
      if (root.hasAttribute("data-playing") !== moving) root.toggleAttribute("data-playing", moving);
      if (!moving) return;
      const rect = root.getBoundingClientRect();
      const position = getComputedStyle(frame);
      const sticky = position.position === "sticky";
      const top = parseFloat(position.top) || 0;
      let next = 0;
      if (sticky) {
        const travel = Math.max(1, rect.height - frame.offsetHeight);
        const t = Math.max(0, Math.min(1, (top - rect.top) / travel));
        next = Math.round(t * (panels.length - 1));
      } else {
        headings.forEach((panel, i) => {
          if (panel.getBoundingClientRect().top <= window.innerHeight * .5) next = i;
        });
      }
      const target = panels[next];
      const offset = sticky ? Math.max(0, target.offsetTop + target.offsetHeight - clip.clientHeight) : 0;
      const translation = -offset + "px";
      if (list.style.getPropertyValue("--shift") !== translation) list.style.setProperty("--shift", translation);
      if (last !== next) {
        root.toggleAttribute("data-reverse", next < last);
        setChapter(next);
        last = next;
      }
      for (const [i, panel] of panels.entries()) {
        // Only the active chapter can receive focus behind the clipping mask.
        if (panel.inert !== (sticky && i !== next)) panel.inert = sticky && i !== next;
      }
      if (rect.top <= window.innerHeight * .65 && rect.bottom >= window.innerHeight * .35 && !visited.has(next)) {
        visited.add(next);
        void trackProductEvent("story_step", { step: next + 1 });
      }
    };
    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    });
    observer?.observe(root);
    const resize = new ResizeObserver(schedule);
    [clip, ...panels].forEach(el => resize.observe(el));
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    const scroll = () => { if (active) schedule(); };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function jump(index: number) {
    const root = section.current;
    const frame = viewport.current;
    if (!root || !frame) return;
    const top = parseFloat(getComputedStyle(frame).top) || 0;
    const travel = root.offsetHeight - frame.offsetHeight;
    window.scrollBy({ top: root.getBoundingClientRect().top - top + travel * index / (chapters.length - 1), behavior: "instant" });
  }
  return { section, viewport, thread, chapter, jump };
}

function Bubble({ by, children }: { by: string; children: ReactNode }) {
  return (
    <div className={s.bubble} data-reply={by === "TSG" || by === "Lucía" || undefined}>
      <strong>{by}</strong>
      {children}
    </div>
  );
}

function StoryPrice({ product, reference }: { product: CatalogProduct; reference: boolean }) {
  const draft = useDesignSession();
  const chosen = useQuantityChosen();
  const [invalidEntry, setInvalidEntry] = useState<string | null>(null);
  const quantity = chosen && draft ? draft.quantity : exampleQuantity;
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
      <Bubble by="Pablo">{quantity ? `¿Y cuánto nos sale si somos ${quantity}?` : "Aún no sabemos cuántos somos. ¿Podemos probar?"}</Bubble>
      <Bubble by="TSG">Probad con vuestra cantidad.</Bubble>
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
              <strong key={unit}>{euros.format(unit / 100)} <span>por persona</span></strong>
              <p key={quantity}>{euros.format(unit * quantity / 100)} en total · IVA incluido</p>
              {!!price?.commonExtrasCents && <small>Incluye {euros.format(price.commonExtrasCents / 100)} de extras por prenda</small>}
            </>}
        </div>
        {reference && <small>Tarifa de referencia</small>}
      </div>
    </>
  );
}

export function GroupStory({ products, reference }: { products: readonly CatalogProduct[]; reference: boolean }) {
  const { section, viewport, thread, chapter, jump } = useStoryProgress();
  const draft = useDesignSession();
  const customInk = useInkChosen() ? draft?.printColor : undefined;
  const chosen = useQuantityChosen();
  const product = products.find((item) => item.slug === draft?.productSlug)
    ?? products.find((item) => item.category === "hoodie") ?? products[0];
  const colors = demoColors(product);
  const first = colors.find(c => c.slug === "azul-marino") ?? colors[0];
  const selected = colors.find((item) => item.name === draft?.color) ?? first;
  const garment = product?.category === "tshirt" ? "camiseta" : "sudadera";
  const nameDesign = demoDesign(product);
  const finalDesign = product?.designs?.find(item => item.active && item.products.includes(product.slug) && item.id === draft?.designStyle) ?? nameDesign;
  const params = new URLSearchParams({ side: "back" });
  if (product) params.set("productSlug", product.slug);
  if (selected) params.set("color", selected.name);
  if (finalDesign && draft?.rendering !== "reference") params.set("designStyle", finalDesign.id);
  if (!chosen) params.set("quantity", String(exampleQuantity));
  else params.set("quantity", String(draft?.quantity ?? "pending"));
  const preview = (scene: 0 | 1 | 3) => {
    const color = scene === 0 ? first : selected;
    if (!product || !color) return null;
    const example = scene === 0 || !draft?.names.trim();
    const design = scene === 3 ? finalDesign : nameDesign;
    return <div className={s.sample} data-scene={scene}>
      <DemoHoodie product={product} color={color} customInk={scene === 0 ? demoInk(color) : customInk}
        design={design} name={scene === 0 ? "LUCÍA" : draft?.name || "NOMBRE"}
        year={scene === 0 ? "2027" : draft?.year ?? "2027"} names={scene === 0 ? "" : draft?.names} />
      <div>
        <span>{storefrontColorName(color)}</span>
        {design?.personalizable && <small>{example ? "Nombres de ejemplo" : "Vuestros nombres"}</small>}
      </div>
      {scene === 0 && <span className={s.reaction} aria-hidden="true">❤️</span>}
    </div>;
  };
  const steps = [
    <>
      <Bubble by="Marta">¿Y si hacemos {garment}s para la graduación?</Bubble>
      <Bubble by="Álex">Pero que sean bonitas, por favor 😂</Bubble>
      <Bubble by="Lucía">Esperad, que he preparado una.</Bubble>
      {preview(0)}
    </>,
    <>
      <Bubble by="Pablo">¿Y si ponemos los nombres de toda la clase?</Bubble>
      <Bubble by="Lucía">{nameDesign ? "Mirad cómo queda el 27." : "Mirad esta combinación."}</Bubble>
      {preview(1)}
      <Bubble by="Marta">¿La probamos en granate?</Bubble>
      {selected && <DemoPalette colors={colors} selected={selected} label="Color en la conversación"
        onSelect={(color) => {
          updateSession({ color: color.name }, demoInk(color));
          void trackProductEvent("color_selected", { color: color.name, product_slug: product.slug });
        }} />}
    </>,
    product ? <StoryPrice product={product} reference={reference} /> : <Bubble by="TSG">Consultad los modelos disponibles con nuestro equipo.</Bubble>,
    <>
      <Bubble by="TSG">¿Os gusta? Así preparamos el pedido.</Bubble>
      <ol className={s.order}>
        <li>Preparamos la maqueta y la revisáis.</li>
        <li>Confirmáis cantidades y tallas.</li>
        <li>Aprobáis el diseño y el importe.</li>
        <li>Completáis el pago acordado.</li>
        <li>Producimos y enviamos el pedido.</li>
      </ol>
      <p className={s.delivery}>{BRAND.delivery}</p>
      {preview(3)}
      <Link prefetch={false} href={"/personalizador?" + params} className={home.primary}>
        Continuar en Studio <span aria-hidden="true">↗</span>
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
              {chapters.map(([a, b], i) => <button key={i} type="button" aria-label={`Escena ${i + 1}. ${a} ${b}`}
                aria-current={i === chapter ? "step" : undefined} onClick={() => jump(i)}>{i + 1}</button>)}
            </div>
            <Link prefetch={false} href="#inspiracion">Saltar historia ↓</Link>
          </div>
          <div className={s.panels}>
            <div className={s.captions}>
              {chapters.map(([a, b, intro], i) => (
                <article key={i} className={s.text} data-active={chapter === i || undefined}
                  style={{ "--row": i + 2, "--mobile": i * 2 + 2 } as CSSProperties}>
                  <span className={s.count}>0{i + 1} / 04</span>
                  <h3>{a} <em>{b}</em></h3>
                  <p>{intro}</p>
                </article>
              ))}
            </div>
            <div className={s.chat}>
              <div className={s.status}>
                <BearMark />
                <div><strong>Promo 27 🎓</strong><small>Conversación de ejemplo</small></div>
              </div>
              <div className={s.window}>
                <div className={s.thread} ref={thread}>
                  {steps.map((step, i) => (
                    <div className={s.block} key={i} data-position={chapter === i ? "active" : chapter > i ? "past" : "future"}
                      style={{ "--row": i + 2, "--mobile": i * 2 + 3 } as CSSProperties}>
                      <span className={s.typing} aria-hidden="true"><i /><i /><i /></span>
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
