"use client";

import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, RotateCw, Maximize2, ZoomIn, ZoomOut, X } from "lucide-react";
import Link from "next/link";
import { DEFAULT_DRAFT } from "@/lib/design-draft";
import { updateSession, useDesignSession, productChange } from "@/lib/design-session";
import type { CatalogProduct } from "@/lib/catalog";
import { supportsLiveDesign } from "@/lib/name-layout";
import { storefrontColorName, storefrontSwatch } from "@/lib/storefront-photo";
import { trackProductEvent } from "@/lib/analytics";
import { ProductPreview } from "./product-preview";
import { demoInk } from "./demo-hoodie";
import s from "./design-showcase.module.css";

const groups = ["Promociones", "Peñas y fiestas"];
const empty = () => {};

export function DesignShowcase({ products }: { products: readonly CatalogProduct[] }) {
  const draft = useDesignSession() ?? DEFAULT_DRAFT;
  const [collection, setCollection] = useState(0);
  const [side, setSide] = useState<"back" | "front">("back");
  const [incompatible, setIncompatible] = useState(false);
  const [near, setNear] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detail, setDetail] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const product = products.find(p => p.active && p.slug === draft.productSlug) ?? products.find(p => p.active);
  const all = (product?.designs ?? []).filter(d => d.active && d.products.includes(product!.slug)).sort((a,b) => a.order - b.order);
  const collections = groups.map((_, i) => all.filter(d => supportsLiveDesign(d.id,d.file) === (i === 0)));
  const visible = collections[collection].length ? collection : 1 - collection;
  const cards = collections[visible];
  const color = product?.colors.find(c => c.name === draft.color) ?? product?.colors[0];
  const initial = Math.max(0, cards.findIndex(d => d.id === draft.designStyle));
  const [index, setIndex] = useState(initial);
  const [viewport, api] = useEmblaCarousel({
    active: near, align: "center", containScroll: false, loop: cards.length >= 3, startIndex: initial,
    duration: 22, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  const selected = Math.min(index, cards.length - 1);
  const design = cards[selected];
  useEffect(() => {
    const target = region.current;
    if (!target) return;
    if (!window.IntersectionObserver) {
      const frame = requestAnimationFrame(() => setNear(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "500px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!api || !near) return;
    // Embla owns slide placement. Only the child artwork scales, keeping
    // slide widths and snap points constant across a drag or a loop seam.
    const paint = () => {
      const progress = api.scrollProgress();
      const snaps = api.scrollSnapList();
      const nodes = api.slideNodes();
      const loop = api.internalEngine().options.loop;
      const count = loop ? snaps.length : Math.max(1, snaps.length - 1);
      snaps.forEach((snap, i) => {
        const d = Math.abs(snap - progress);
        const delta = Math.min(1, (loop ? Math.min(d, Math.abs(1 - d)) : d) * count);
        const slide = nodes[i];
        if (!slide) return;
        const rounded = delta.toFixed(3);
        if (slide.style.getPropertyValue("--distance") !== rounded) slide.style.setProperty("--distance", rounded);
      });
    };
    const sync = () => { setIndex(api.selectedScrollSnap()); paint(); };
    api.on("select", sync).on("reInit", sync).on("scroll", paint);
    api.scrollTo(initial, true);
    sync();
    return () => { api.off("select", sync).off("reInit", sync).off("scroll", paint); };
  }, [api, initial, visible, product?.slug, near]);
  if (!product || !color || !design) return <p>Consúltanos para preparar una propuesta para el grupo.</p>;
  const live = supportsLiveDesign(design.id, design.file);
  const params = new URLSearchParams({ productSlug: product.slug, designStyle: design.id, color: color.name, step: "espalda" });
  params.set("quantity", String(draft.quantity ?? "pending"));
  const photo = (entry: typeof design, fullResolution = false) => <ProductPreview product={product} color={color} side={side} design={entry} summary={entry.name}
    animateSideChange fullResolution={fullResolution} onLoad={empty} onAssetError={empty}
    sleeve={{type:draft.sleeveFlag, detail:draft.sleeveDetail, technique:draft.sleeveTechnique}}
    overlay={{ frontType: draft.frontType, frontText: draft.frontText, frontLogo: draft.frontLogo, backName: draft.name,
      backLines: [], printColor: draft.printColor, live: { year: draft.year, names: draft.names } }} />;
  const rotate = <button className={s.turn} type="button" onClick={() => setSide(side === "front" ? "back" : "front")}><RotateCw size={17} /> {side === "front" ? "Ver espalda" : "Ver delante"}</button>;
  const choose = <Link prefetch={false} className={s.cta} href={"/personalizador?" + params}
    onClick={() => {
      updateSession({ productSlug:product.slug, color:color.name, designStyle:design.id, rendering:"live" });
      void trackProductEvent("gallery_selected", { design_style: design.id, product_slug:product.slug });
    }}>Quiero este diseño <ArrowRight size={20} aria-hidden="true" /></Link>;
  function expand() {
    setDialogOpen(true);
    dialog.current?.showModal();
  }
  function stepBy(by: number) {
    if (!cards.length) return;
    api?.scrollTo((selected + by + cards.length) % cards.length);
  }
  return <div ref={region} className={s.showcase} role="region" aria-label="Inspiración para el grupo" aria-roledescription="carrusel">
    <div className={s.options}>
      <div role="group" aria-label="Colección">
        {groups.map((label, i) => collections[i].length > 0 && <button key={label} type="button" aria-pressed={i === visible}
          onClick={() => { setCollection(i); setSide("back"); }}>{label}</button>)}
      </div>
      <div role="group" aria-label="Modelo de la galería">
        {products.filter(p => p.active).map(p => <button key={p.slug} type="button" aria-pressed={p.slug === product.slug}
          onClick={() => {
            const patch = productChange(draft, p);
            setIncompatible(!patch);
            if (patch) updateSession(patch);
          }}>{p.category === "hoodie" ? "Sudadera" : "Camiseta"}</button>)}
      </div>
    </div>
    {incompatible && <p role="status">Revisa los colores y acabados en el editor antes de cambiar de modelo.</p>}
    <div className={s.stage} tabIndex={0} role="group" aria-label="Diseños. Usa las flechas de izquierda y derecha para cambiar."
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault(); stepBy(event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className={s.viewport} ref={viewport}>
        <div className={s.track}>
          {cards.map((entry,i) => <div key={entry.id} className={s.slide} data-selected={i === selected} aria-hidden={i !== selected}>
            <div className={s.photo} onClick={() => i === selected ? expand() : api?.scrollTo(i)}>
              {near && photo(entry)}
            </div>
            <span>{entry.name}</span>
          </div>)}
        </div>
      </div>
      <button ref={opener} type="button" className={s.expand} aria-label="Ampliar la prenda"
        aria-haspopup="dialog" onClick={expand}><Maximize2 size={20} /></button>
      {cards.length > 1 && <>
        <button type="button" className={s.prev} aria-label="Diseño anterior" onClick={() => stepBy(-1)}><ArrowLeft /></button>
        <button type="button" className={s.next} aria-label="Diseño siguiente" onClick={() => stepBy(1)}><ArrowRight /></button>
      </>}
    </div>
    <div className={s.dots} role="group" aria-label="Ir a un diseño">
      {cards.map((item, i) => <button key={item.id} type="button" aria-pressed={i === selected} aria-label={item.name} onClick={() => api?.scrollTo(i)}><i /></button>)}
    </div>
    <div className={s.details}>
      <div aria-live="polite" aria-atomic="true">
        <small>{String(selected + 1).padStart(2,"0")} / {String(cards.length).padStart(2,"0")} · {storefrontColorName(color)}</small>
        <h3>{design.name}</h3>
        <p>{live ? draft.names.trim() ? "Con los nombres de vuestro grupo" : "Nombres de ejemplo" : "El equipo puede adaptar el dibujo en la maqueta."}</p>
      </div>
      <div className={s.tools}>
        <div className={s.swatches} role="group" aria-label="Color de la galería">
          {product.colors.map(c => <button key={c.name} type="button" aria-label={storefrontColorName(c)} title={storefrontColorName(c)} aria-pressed={color.name === c.name}
            onClick={() => updateSession({color:c.name}, demoInk(c))}><i style={{ backgroundColor: storefrontSwatch(c) }} /></button>)}
        </div>
        {rotate}
      </div>
      {choose}
    </div>
    <dialog ref={dialog} className={s.dialog} aria-label="Vista ampliada de la galería"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onClose={() => {
        setDialogOpen(false);
        setDetail(false);
        opener.current?.focus({ preventScroll: true });
      }}>
      <div className={s.enlarged}>
        <div className={s.dialogHeader}>
          <div><strong>{design.name}</strong><small>{storefrontColorName(color)} · {side === "front" ? "Delante" : "Espalda"}</small></div>
          <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        <div className={s.zoom} data-detail={detail} data-side={side}>
          {dialogOpen && photo(design, true)}
          <button type="button" aria-label={detail ? "Ver prenda completa" : "Ver estampado de cerca"} onClick={() => setDetail(!detail)}>
            {detail ? <ZoomOut /> : <ZoomIn />}
          </button>
        </div>
        <div className={s.dialogActions}>{rotate}{choose}</div>
      </div>
    </dialog>
  </div>;
}
