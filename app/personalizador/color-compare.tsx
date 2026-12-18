"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftRight, Check, X } from "lucide-react";
import type { CatalogColor, CatalogProduct } from "@/lib/catalog";
import { storefrontColorName, storefrontSwatch } from "@/lib/storefront-photo";
import s from "../_components/launch.module.css";
import studio from "./personalizer.module.css";

type Side = "front" | "back";
type Props = {
  product: CatalogProduct;
  current: CatalogColor;
  initialSide: Side;
  preview: (full: boolean, side: Side, color: CatalogColor) => ReactNode;
  choose: (color: CatalogColor) => void;
  dismiss: () => void;
  example: boolean;
};

export default function ColorCompare({ product, current, initialSide, preview, choose, dismiss, example }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [side, setSide] = useState(initialSide);
  const [active, setActive] = useState(0);
  const [colors, setColors] = useState(() => {
    const alternatives = product.colors.filter((c) => c.name !== current.name);
    const second = alternatives.find((c) => c.name === (current.name === "Granate" ? "Azul marino" : "Granate"));
    return [current, second ?? alternatives[0]];
  });
  useEffect(() => { dialog.current?.showModal(); }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} onClose={dismiss} aria-labelledby="compare-title" className={`${s.dialog} ${studio.compare}`}>
      <div className={studio.compareHeading}>
        <h2 id="compare-title">Comparar colores</h2>
        <button onClick={close} className={studio.round} aria-label="Cancelar comparación"><X size={20} /></button>
      </div>
      <div className={studio.compareTools}>
        <div role="group" aria-label="Alternativa visible" className={studio.compareTabs}>
          {["A", "B"].map((label, index) =>
            <button key={label} aria-pressed={index === active} onClick={() => setActive(index)}>{label}</button>)}
        </div>
        <button className={studio.tool} onClick={() => setSide(side === "front" ? "back" : "front")}>
          <ArrowLeftRight size={17} /> Ver {side === "front" ? "espalda" : "delante"}
        </button>
      </div>
      <div className={studio.comparePair}>
        {colors.map((option, index) => {
          const label = index ? "B" : "A";
          return <div key={label} data-active={index === active} className={studio.variant}>
            <label>
              <strong>{label}</strong>
              <span aria-hidden="true" style={{ background: storefrontSwatch(option) }} />
              <select aria-label={`Color ${label}`} value={option.name} onChange={(event) => {
                const choice = product.colors.find((c) => c.name === event.target.value);
                if (choice) setColors(colors.map((c, i) => i === index ? choice : c));
              }}>
                {product.colors.map(c => <option key={c.name} value={c.name} disabled={colors[1 - index].name === c.name}>{storefrontColorName(c)}</option>)}
              </select>
            </label>
            <div className={`${s.previewImage} ${studio.normalCanvas}`}
              onTouchStart={(event) => {
                const start = event.touches[0];
                touch.current = event.touches.length === 1 ? { x: start.clientX, y: start.clientY } : null;
              }}
              onTouchCancel={() => { touch.current = null; }}
              onTouchEnd={(event) => {
                const start = touch.current;
                touch.current = null;
                if (!start) return;
                const end = event.changedTouches[0];
                const dx = end.clientX - start.x;
                if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.5) setActive(dx < 0 ? 1 : 0);
              }}
            >{preview(false, side, option)}</div>
            <button className={studio.primary} onClick={() => { choose(option); close(); }}>
              <Check size={18} /> Elegir {storefrontColorName(option)}
            </button>
          </div>;
        })}
      </div>
      <p className={s.muted}>{example && side === "back" && "Nombres de ejemplo · "}Mismo diseño y misma tinta. Solo cambia el tejido.</p>
      <button className={s.quiet} onClick={close}>Cancelar</button>
    </dialog>
  );
}
