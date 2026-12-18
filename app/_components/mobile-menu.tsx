"use client";

import { useEffect, useRef, type ReactNode } from "react";
import s from "./launch.module.css";
import { Menu } from "lucide-react";

export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const element = menu.current;
    if (!element) return;
    const header = element.closest("header[data-home]");
    const compact = () => header?.toggleAttribute("data-compact", scrollY > 24);
    compact();
    if (header) window.addEventListener("scroll", compact, { passive: true });
    function dismiss(event: Event) {
      if (element?.open && event.target instanceof Node && !element.contains(event.target)) {
        element.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      window.removeEventListener("scroll", compact);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  return (
    <details ref={menu} className={s.menu} onKeyDown={(event) => {
      if (event.key === "Escape" && event.currentTarget.open) {
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      } else if (event.key === "ArrowDown" && event.target instanceof HTMLElement && event.target.tagName === "SUMMARY") {
        event.preventDefault();
        event.currentTarget.open = true;
        event.currentTarget.querySelector("a")?.focus();
      }
    }}>
      <summary>Menú <Menu aria-hidden="true" size={20} strokeWidth={2} /></summary>
      <nav aria-label="Principal móvil" onClick={(event) => {
        if (menu.current && event.target instanceof Element && event.target.closest("a")) {
          menu.current.open = false;
        }
      }}>{children}</nav>
    </details>
  );
}
