"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, RotateCw, X } from "lucide-react";
import { useEffect, useReducer, useRef, useState, type Dispatch, type MouseEvent, type PointerEvent } from "react";
import { BRAND } from "@/lib/brand";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import { trackProductEvent } from "@/lib/analytics";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { storefrontColorName } from "@/lib/storefront-photo";
import { hasPersonalDesign, updateSession, useDesignSession, useInkChosen } from "@/lib/design-session";
import { demoColors, demoInk, DemoHoodie, DemoPalette, demoLink, type Face } from "./demo-hoodie";
import { campaign, CampaignArt, CampaignWords } from "./campaign-art";
import c from "./premium-home.module.css";

type Frame = { index: number; serial: number; color?: string; side?: Face };
type Reel = {
  current: Frame; previous?: Frame; next?: Frame; ready: number;
  firstReady: boolean; due: boolean; paused: boolean; error?: string;
};
type Cue =
  | { type: "pause" | "play" | "advance" | "settle" | "prepared" | "suspend" }
  | { type: "load" | "failed"; frame: Frame; bit: number }
  | { type: "show"; index: number; manual: boolean }
  | { type: "custom"; color: string; side: Face };

const initial: Reel = {
  current: { index: 0, serial: 0 }, ready: 0, firstReady: false, due: false, paused: false,
};
function commit(state: Reel): Reel {
  // Do not change the heading, palette or CTA until both photographs have loaded.
  if (!state.due || !state.next || state.ready !== 3) return state;
  return { ...state, previous: state.current, current: state.next, next: undefined,
    ready: 0, due: false, firstReady: true, error: undefined };
}
function project(state: Reel, action: Cue): Reel {
  switch (action.type) {
    case "pause": return { ...state, paused: true, due: false, next: undefined, ready: 0 };
    case "play": return { ...state, paused: false, error: undefined };
    case "advance": return state.paused ? state : commit({ ...state, due: true });
    // A slow image may still decode offscreen. Keep it warm, but wait for a
    // fresh on-screen interval before making it the active automatic scene.
    case "suspend": return state.paused || !state.due ? state : { ...state, due: false };
    case "settle": return { ...state, previous: undefined };
    case "prepared": return state.firstReady ? state : { ...state, firstReady: true };
    case "custom": return { ...state, paused: true, previous: undefined, next: undefined, ready: 0, due: false,
      error: undefined, current: { ...state.current, color: action.color, side: action.side } };
    case "show": {
      if (!action.manual && (state.paused || state.next)) return state;
      if (action.manual && action.index === state.current.index && !state.current.color)
        return { ...state, paused: true, next: undefined, ready: 0, due: false, error: undefined };
      const same = state.next?.index === action.index;
      return commit({ ...state, paused: action.manual, due: action.manual || state.due,
        next: same ? state.next : { index: action.index, serial: state.current.serial + 1 },
        ready: same ? state.ready : 0, error: undefined });
    }
    case "load":
      return state.next !== action.frame ? state : commit({ ...state, ready: state.ready | action.bit });
    case "failed":
      if (state.current === action.frame) return { ...state, firstReady: true,
        error: "No se pudo cargar esa foto. Puedes elegir otro color o diseño." };
      return state.next !== action.frame ? state : { ...state, paused: true, next: undefined,
        ready: 0, due: false, error: "No se pudo cargar esa foto. Prueba otra escena o vuelve a intentarlo." };
  }
}

function useStage(dispatch: Dispatch<Cue>) {
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let frame = 0;
    let x = 0;
    let y = 0;
    function draw() {
      frame = 0;
      if (!element || !inView || document.hidden) return;
      const progress = Math.min(1, Math.max(0, window.scrollY / (element.offsetHeight * .7)));
      element.style.setProperty("--spread", motion.matches ? "0" : String(progress));
      element.style.setProperty("--dx", motion.matches ? "0" : String(x));
      element.style.setProperty("--dy", motion.matches ? "0" : String(y));
    }
    function schedule() {
      if (inView && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    }
    function move(event: globalThis.PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches || !element) return;
      const bounds = element.getBoundingClientRect();
      x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
      y = 2 * (event.clientY - bounds.top) / bounds.height - 1;
      schedule();
    }
    function reset() { x = y = 0; schedule(); }
    function visibility() {
      if (!inView || document.hidden || motion.matches) dispatch({ type: "suspend" });
      setVisible(inView && !document.hidden);
      setReduced(motion.matches);
      reset();
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      visibility();
    });
    observer.observe(element);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", visibility);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", visibility);
    };
  }, [dispatch]);
  return { stage, visible, reduced };
}

function resolveFrame(product: CatalogProduct | undefined, colors: CatalogColor[], frame: Frame) {
  const scene = campaign[frame.index];
  const color = colors.find(item => frame.color ? item.name === frame.color : item.slug === scene.slug) ?? colors[0];
  const other = colors.find(item => item.slug === scene.secondary && item !== color) ?? colors.find(item => item !== color);
  const design = (id: string) => product?.designs?.find(item =>
    item.active && item.products.includes(product.slug) && item.view === "back" && item.id === id);
  const artwork = design(scene.design) ?? (frame.index === 3 ? design("tarragona") : undefined) ?? design("number27");
  const side: Face = frame.side ?? (frame.index === 2 ? "front" : "back");
  const back = side === "front" || frame.index === 1 || frame.index === 6;
  return { scene, color, side, other, artwork, secondDesign: design("number27"), otherFace: back ? "back" as const : "front" as const };
}

export function InteractiveHero({ product }: { product?: CatalogProduct }) {
  const [reel, dispatch] = useReducer(project, initial);
  const { stage, visible, reduced } = useStage(dispatch);
  const { current, previous, next, paused, firstReady } = reel;
  const draft = useDesignSession();
  const protectedDraft = hasPersonalDesign(draft, useInkChosen());
  const colors = demoColors(product);
  const { color, side, artwork } = resolveFrame(product, colors, current);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const sessionColor = useRef<string | undefined>(undefined);
  const playing = Boolean(product && color) && visible && !paused && !reduced;
  const href = demoLink(product, color, side, undefined, artwork,
    side === "front" ? DEFAULT_DRAFT.frontText : undefined);
  // The second shot reuses the first navy back. If it is unavailable, the
  // travel shot is the first independent pair we can safely display.
  const following = current.serial === 0 && reel.error ? 2 : (current.index + 1) % campaign.length;

  // A change made in the story should also reach the palette. Hydrating an
  // existing design, on the other hand, must not start a new editing session.
  useEffect(() => {
    const before = sessionColor.current;
    sessionColor.current = draft?.color;
    if (before === undefined || !draft?.color || draft.color === before || draft.color === color?.name) return;
    const frame = requestAnimationFrame(() => dispatch({ type: "custom", color: draft.color, side }));
    return () => cancelAnimationFrame(frame);
  }, [draft?.color, color?.name, side]);

  useEffect(() => {
    if (!playing) return;
    const due = setTimeout(() => dispatch({ type: "advance" }), current.serial === 0 ? 2000 : 3200);
    return () => clearTimeout(due);
  }, [playing, current.serial]);

  useEffect(() => {
    if (!playing || !firstReady || next) return;
    const prime = setTimeout(() => dispatch({ type: "show", index: following, manual: false }), previous ? 750 : 80);
    return () => clearTimeout(prime);
  }, [playing, firstReady, next, previous, following]);

  useEffect(() => {
    if (!previous) return;
    const timer = setTimeout(() => dispatch({ type: "settle" }), reduced ? 0 : 740);
    return () => clearTimeout(timer);
  }, [previous, reduced]);

  function select(index: number) {
    dispatch({ type: "show", index: (index + campaign.length) % campaign.length, manual: true });
    void trackProductEvent("hero_interaction", { step: index + 1 });
  }
  function choose(item: CatalogColor, face = side) {
    if (!protectedDraft) updateSession({ color: item.name }, demoInk(item));
    dispatch({ type: "custom", color: item.name, side: face });
    void trackProductEvent("hero_interaction", { color: item.name, placement: face });
  }
  function open(event: MouseEvent<HTMLAnchorElement>) {
    dispatch({ type: "pause" });
    if (protectedDraft) {
      event.preventDefault();
      dialog.current?.showModal();
    }
  }
  function endSwipe(event: PointerEvent) {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      swiped.current = true;
      select(current.index + (dx < 0 ? 1 : -1));
    }
  }
  const position = (paused && next ? next : current).index;

  return (
    <section id="inicio" className={c.hero} aria-labelledby="home-heading" data-scene={current.index + 1}
      data-paused={paused || reduced || undefined} data-suspended={!visible || undefined}>
      <div className={c.intro}>
        <span className={c.kicker}>Tu Sudadera en Grupo</span>
        <h1 id="home-heading">
          <span className={c.line}>Sudaderas</span>{" "}
          <span className={c.line}>personalizadas</span>{" "}
          <span className="sr-only">para grupos.</span>
          <em aria-hidden="true" className={c.window} data-first={current.serial === 0 || undefined}>
            {previous && <CampaignWords key={previous.serial} index={previous.index} exiting />}
            <CampaignWords key={current.serial} index={current.index} />
          </em>
          <svg key={current.serial} className={c.underline} aria-hidden="true" viewBox="0 0 360 17" fill="none">
            <path d="M4 13Q152 -7 355 10Q190 3 12 16Z" fill="currentColor" />
          </svg>
        </h1>
        <p>{BRAND.promise}</p>
      </div>
      {product && color && <div className={c.studio}>
        <div ref={stage} className={c.stage} role="group" aria-label="Ejemplos de personalización"
          onPointerDown={(event) => {
            swiped.current = false;
            if (event.isPrimary && event.pointerType !== "mouse") start.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={endSwipe} onPointerCancel={() => { start.current = null; }}
          onClickCapture={event => {
            if (swiped.current && event.detail) { event.stopPropagation(); event.preventDefault(); swiped.current = false; }
          }}>
          <div className={c.paper} aria-hidden="true" />
          {[previous, current, next].map(frame => {
            if (!frame) return null;
            const live = frame === current;
            const waiting = frame === next;
            const { scene, color: garment, side: face, other, otherFace, artwork: design, secondDesign } = resolveFrame(product, colors, frame);
            const fail = () => dispatch({ type: "failed", frame, bit: 0 });
            return <div key={frame.serial + "-" + frame.index} className={c.plane}
              data-mode={waiting ? "pending" : live ? frame.serial === 0 ? "intro" : "current" : "out"}
              data-shot={frame.index + 1} aria-hidden={!live || undefined}>
              <CampaignArt index={frame.index} />
              <div className={c.lead} data-color={garment.slug} data-side={face} data-design={design?.id}>
                <DemoHoodie product={product} color={garment} side={face} design={design}
                  name={scene.name || "LUCÍA"} priority={frame.serial === 0}
                  onReady={() => dispatch(waiting ? { type: "load", frame, bit: other ? 1 : 3 } : { type: "prepared" })}
                  onAssetError={fail} />
                {live && <Link prefetch={false} href={href} onClick={open} className={c.garmentAction} draggable={false}
                  aria-label={`Probar la sudadera en ${garment.name.toLowerCase()} · ${face === "back" ? "espalda" : "pecho"}`} />}
              </div>
              {other && <div className={c.alternate}>
                <DemoHoodie product={product} color={other} side={otherFace} design={secondDesign}
                  onReady={() => dispatch({ type: "load", frame, bit: 2 })} onAssetError={fail} />
                {live && <button type="button" className={c.garmentAction}
                  aria-label={`Probar otra sudadera en ${other.name.toLowerCase()}`} onClick={() => choose(other, otherFace)} />}
              </div>}
            </div>;
          })}
          <span className={c.example}>{side === "front" ? "Coordenadas de ejemplo" : artwork?.personalizable ? "Nombres de ejemplo" : "Diseño de ejemplo"}</span>
        </div>
        <div className={c.controls} role="group" aria-label="Presentación de diseños"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              select(position + (event.key === "ArrowRight" ? 1 : -1));
            }
          }}>
          <span className={c.count} aria-hidden="true">0{current.index + 1} <span>/ 07</span></span>
          <button type="button" aria-label="Diseño anterior" onClick={() => select(position - 1)}><ChevronLeft size={21} /></button>
          {campaign.map((item, index) => <button key={item.slug} type="button" className={c.tick}
            aria-label={`Diseño ${index + 1} para ${item.phrase.slice(0, -1)}`}
            aria-pressed={index === current.index} onClick={() => select(index)}><span /></button>)}
          {!reduced && <button type="button" className={c.pause}
            aria-label={paused ? "Reanudar presentación" : "Pausar presentación"}
            onClick={() => dispatch({ type: paused ? "play" : "pause" })}>
            {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
          </button>}
          <button type="button" aria-label="Diseño siguiente" onClick={() => select(position + 1)}><ChevronRight size={21} /></button>
        </div>
        <div className={c.selector}>
          <DemoPalette colors={colors} selected={color} onSelect={choose} label="Color de la sudadera de portada" />
          <span className={c.selection}>{storefrontColorName(color)} · {side === "back" ? "Espalda" : "Pecho"}</span>
          <button type="button" className={c.flip} onClick={() => choose(color, side === "back" ? "front" : "back")}
            aria-label={side === "back" ? "Girar para ver el pecho" : "Girar para ver la espalda"}>
            <RotateCw aria-hidden="true" size={17} /><span>Girar</span>
          </button>
        </div>
        <span className="sr-only" role="status">{paused && !next && !reel.error ? `${color.name}, ${side === "back" ? artwork?.name ?? "espalda" : "pecho"}` : ""}</span>
        {reel.error && <p className={c.warning} role="status">{reel.error}</p>}
      </div>}
      <div className={c.actions}>
        <Link prefetch={false} className={c.primary} href={href} onClick={open}>
          {color ? "Probar este diseño" : "Personalizar mi prenda"} <ArrowUpRight aria-hidden="true" size={22} />
        </Link>
        <Link prefetch={false} href="#precios" className={c.calculate} onClick={() => dispatch({ type: "pause" })}>
          <ArrowDown aria-hidden="true" size={20} />
          <span>Calcular precio<small>Sin dejar tus datos</small></span>
        </Link>
      </div>
      <dialog ref={dialog} className={c.confirm} aria-labelledby="copy-title">
        <button type="button" className={c.dismiss} onClick={() => dialog.current?.close()} aria-label="Cerrar"><X /></button>
        <h2 id="copy-title">Ya tienes un diseño</h2>
        <p>Prueba esta combinación en una copia. En el personalizador podrás recuperar tu diseño original.</p>
        <Link prefetch={false} className={c.primary} href={href + (href.includes("?") ? "&" : "?") + "ejemplo=1"}>Probar en una copia ↗</Link>
        <Link prefetch={false} href="/personalizador">Conservar mi diseño</Link>
      </dialog>
    </section>
  );
}
