"use client";

import Link from "next/link";
import { ArrowDown, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import { trackProductEvent } from "@/lib/analytics";
import { updateSession, useDesignSession, useInkChosen } from "@/lib/design-session";
import { demoColors, demoDesign, demoInk, DemoHoodie, DemoPalette, demoLink, HoodieSilhouettes, type Face } from "./demo-hoodie";
import c from "./premium-home.module.css";
import s from "./launch.module.css";

function useSpreadMotion() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element || !window.IntersectionObserver) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let visible = false;
    let frame = 0;
    let x = 0;
    let y = 0;
    function draw() {
      frame = 0;
      if (!element || !visible) return;
      const progress = Math.min(1, Math.max(0, window.scrollY / (element.offsetHeight * .7)));
      element.style.setProperty("--spread", motion.matches ? String(progress) : "0");
      element.style.setProperty("--dx", motion.matches ? String(x) : "0");
      element.style.setProperty("--dy", motion.matches ? String(y) : "0");
    }
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(draw);
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !motion.matches || !element) return;
      const bounds = element.getBoundingClientRect();
      x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
      y = 2 * (event.clientY - bounds.top) / bounds.height - 1;
      schedule();
    }
    function reset() { x = y = 0; schedule(); }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(element);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", reset);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", reset);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", reset);
    };
  }, []);
  return stage;
}

export function InteractiveHero({ product }: { product?: CatalogProduct }) {
  const stage = useSpreadMotion();
  const draft = useDesignSession();
  const customInk = useInkChosen() ? draft?.printColor : undefined;
  const [side, setSide] = useState<Face>("back");
  const colors = demoColors(product);
  const selected = colors.find((item) => item.name === draft?.color) ?? colors[0];
  const alternate = colors.find((item) => item !== selected && item.slug === "granate")
    ?? colors.find((item) => item !== selected);
  const href = demoLink(product, selected, side, customInk);
  const demonstration = demoDesign(product);

  function choose(color: CatalogColor, face = side) {
    updateSession({ color: color.name }, demoInk(color));
    setSide(face);
    void trackProductEvent("hero_interaction", { color: color.name, placement: face });
  }

  return (
    <section id="inicio" className={`${s.wrap} ${c.hero}`} aria-labelledby="home-heading">
      <div className={c.intro}>
        <span className={c.kicker}>Colegios · viajes · peñas · amigos</span>
        <h1 id="home-heading">
          <span>Sudaderas</span>{" "}
          <span>personalizadas</span>{" "}
          <em>para grupos.
            <svg viewBox="0 0 360 17" fill="none" aria-hidden="true">
              <path d="M3 13Q152 -7 355 10Q190 3 12 16Z" fill="#28718e" />
            </svg>
          </em>
        </h1>
        <p>{BRAND.promise}</p>
      </div>
      {product && selected && <div className={c.studio}>
        <HoodieSilhouettes />
        <div ref={stage} className={c.stage} role="group" aria-label="Ejemplos de personalización">
          <div className={c.lead}>
            <DemoHoodie product={product} color={selected} side={side} customInk={customInk} priority />
            <Link prefetch={false} href={href} className={c.garmentAction}
              aria-label={`Ver mi diseño en ${selected.name.toLowerCase()} · ${side === "back" ? "espalda" : "pecho"}`} />
          </div>
          {alternate && <div className={c.alternate}>
            <DemoHoodie product={product} color={alternate} side={side === "back" ? "front" : "back"} customInk={customInk} />
            <button type="button" className={c.garmentAction} aria-label={`Probar otra sudadera en ${alternate.name.toLowerCase()}`}
              onClick={() => choose(alternate, side === "back" ? "front" : "back")} />
          </div>}
          <Link prefetch={false} className={c.sticker} href="#inspiracion">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path fill="#eaff69" stroke="#0b1830" strokeWidth="1.25"
                d="M50 1L58 8L69 5L74 15L85 15L85 26L95 31L92 42L99 50L92 58L95 69L85 74L85 85L74 85L69 95L58 92L50 99L42 92L31 95L26 85L15 85L15 74L5 69L8 58L1 50L8 42L5 31L15 26L15 15L26 15L31 5L42 8Z" />
            </svg>
            Ver más<br />diseños ↗
          </Link>
          {demonstration && <span className={c.example}>Nombres de ejemplo</span>}
        </div>
        <div className={c.selector}>
          <DemoPalette colors={colors} selected={selected} onSelect={choose} label="Color de la sudadera de portada" />
          <output>{selected.name} · {side === "back" ? "Espalda" : "Pecho"}</output>
          <button type="button" className={c.flip} onClick={() => choose(selected, side === "back" ? "front" : "back")}
            aria-label={side === "back" ? "Girar para ver el pecho" : "Girar para ver la espalda"}>
            <RotateCw aria-hidden="true" size={17} /><span>Girar</span>
          </button>
        </div>
      </div>}
      <div className={c.actions}>
        <Link prefetch={false} className={c.primary} href={href}>Diseñar mi sudadera <span aria-hidden="true">↗</span></Link>
        <Link prefetch={false} href="#precios" className={c.calculate}>
          <ArrowDown aria-hidden="true" size={21} />
          <span>Calcular precio<small>Sin dejar tus datos</small></span>
        </Link>
      </div>
    </section>
  );
}
