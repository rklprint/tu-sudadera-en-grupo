"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./classic-home.module.css";

export function LookbookStage({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = stage.current;
    if (!element || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const compact = window.matchMedia("(max-width: 790px)");
    let visible = false;
    let frame = 0;

    function update() {
      frame = 0;
      if (!element || !visible || !motion.matches) return;
      const { top, height } = element.getBoundingClientRect();
      const start = window.innerHeight * (compact.matches ? .76 : .8);
      const travel = height * (compact.matches ? .56 : .8);
      const distance = Math.min(window.scrollY, start - top);
      const progress = Math.max(0, Math.min(1, distance / Math.max(1, travel)));
      element.style.setProperty("--spread", progress.toFixed(3));
    }

    function schedule() {
      if (visible && motion.matches && !frame) frame = requestAnimationFrame(update);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(element);
    motion.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <div ref={stage} className={styles.stage} role="group" aria-label="Ejemplos de personalización">{children}</div>;
}
