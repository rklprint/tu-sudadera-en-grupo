"use client";

import { useEffect, useRef, type ReactNode } from "react";
import s from "./launch.module.css";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const element = menu.current;
    if (!element) return;
    function dismiss(event: Event) {
      if (element?.open && event.target instanceof Node && !element.contains(event.target)) {
        element.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  return (
    <details ref={menu} className={s.menu} onKeyDown={(event) => {
      if (event.key === "Escape" && event.currentTarget.open) {
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }
    }}>
      <summary>Menú <span aria-hidden="true">☰</span></summary>
      <nav aria-label="Principal móvil" onClick={(event) => {
        if (menu.current && event.target instanceof Element && event.target.closest("a")) {
          menu.current.open = false;
        }
      }}>{children}</nav>
    </details>
  );
}
