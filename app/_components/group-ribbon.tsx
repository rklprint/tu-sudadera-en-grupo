"use client";

import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import c from "./premium-home.module.css";

const groups = [
  ["Promociones", "/sudaderas-fin-de-curso"],
  ["Viajes de estudios", "/sudaderas-viaje-estudios"],
  ["Peñas", "/sudaderas-penas"],
  ["Equipos y clubes", "/sudaderas-equipos-clubes"],
  ["Colegios e institutos", "/sudaderas-colegios-institutos"],
];

export function GroupRibbon() {
  const [paused, setPaused] = useState(false);
  const band = useRef<HTMLElement>(null);
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = band.current;
    const sequence = first.current;
    if (!element || !sequence) return;
    let visible = false;
    const update = () => element.toggleAttribute("data-hidden", !visible || document.hidden);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    const resize = new ResizeObserver(() => element.style.setProperty("--cycle", sequence.offsetWidth / 30 + "s"));
    observer.observe(element);
    resize.observe(sequence);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return (
    <nav ref={band} className={c.ribbon} aria-label="Sudaderas por tipo de grupo" data-paused={paused || undefined}>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Reanudar cinta de grupos" : "Pausar cinta de grupos"}>
        {paused ? <Play aria-hidden="true" size={16} fill="currentColor" /> : <Pause aria-hidden="true" size={16} fill="currentColor" />}
      </button>
      <div className={c.belt}>
        <div className={c.track}>
          {[false, true].map(copy => (
            <div className={c.sequence} key={String(copy)} aria-hidden={copy || undefined} ref={copy ? undefined : first}>
              {groups.map(([label, href]) => (
                <Link prefetch={false} key={href} href={href} tabIndex={copy ? -1 : undefined}>{label}</Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
