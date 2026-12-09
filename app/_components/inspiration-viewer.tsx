"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./inspiration-viewer.module.css";
import ui from "./launch.module.css";

function inBackHalf(element: HTMLElement) {
  return element.getBoundingClientRect().top < -window.innerHeight * 0.1;
}

export function InspirationViewer({ front, back, color, design, href }: {
  front: ReactNode; back: ReactNode; color: string; design: string; href: string;
}) {
  const section = useRef<HTMLElement>(null);
  const scrollZone = useRef<boolean | undefined>(undefined);
  const [interactive, setInteractive] = useState(false);
  const [side, setSide] = useState<"front" | "back">("front");

  useEffect(() => {
    const element = section.current;
    if (!element || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let active = false;
    let frame = 0;
    function update() {
      frame = 0;
      const pastFront = inBackHalf(element!);
      if (pastFront !== scrollZone.current) {
        scrollZone.current = pastFront;
        setSide(pastFront ? "back" : "front");
      }
    }
    function schedule() {
      if (motion.matches && active && !frame) frame = requestAnimationFrame(update);
    }
    const inView = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    });
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (motion.matches) entry.target.animate?.(
          [{ transform: "translateY(12px)", opacity: 0.8 }, { transform: "none", opacity: 1 }],
          { duration: 340, easing: "ease-out" },
        );
      }
    });
    function configure() {
      setInteractive(motion.matches);
      scrollZone.current = undefined;
      schedule();
    }
    configure();
    inView.observe(element);
    document.querySelectorAll("[data-scroll-reveal] > article").forEach(card => reveal.observe(card));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", configure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", configure);
      inView.disconnect();
      reveal.disconnect();
    };
  }, []);

  function choose(view: "front" | "back") {
    if (section.current) scrollZone.current = inBackHalf(section.current);
    setSide(view);
  }

  return (
    <section ref={section} aria-label="Un diseño por delante y por detrás" className={styles.track}
      data-interactive={interactive || undefined}>
      <div className={styles.spread}>
        <div className={styles.notes}>
          <h3>Una sudadera,<br /><em>dos caras.</em></h3>
          <p>CLASE en el pecho. En la espalda, PROMO sobre el diseño {design}. Ambas caras en {color.toLowerCase()}.</p>
          {interactive && <>
            <div className={ui.toggle} role="group" aria-label="Cara del ejemplo">
              <button type="button" aria-pressed={side === "front"} onClick={() => choose("front")}>Delante</button>
              <button type="button" aria-pressed={side === "back"} onClick={() => choose("back")}>Espalda</button>
            </div>
            <a className={ui.button} href={href + "&side=" + side}>Probar este diseño ↗</a>
          </>}
        </div>
        <div className={styles.photos}>
          {(["front", "back"] as const).map(view => (
            <figure key={view} aria-hidden={interactive && view !== side || undefined} data-current={view === side}>
              {view === "front" ? front : back}
              <figcaption>{view === "front" ? "Delante" : "Espalda"} · {color}</figcaption>
              {!interactive && <a className={ui.secondary} href={href + "&side=" + view}>Probar este diseño · {view === "front" ? "delante" : "espalda"} ↗</a>}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
