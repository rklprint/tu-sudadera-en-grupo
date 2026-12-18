import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BearMark } from "./bear-mark";
import { MobileMenu } from "./mobile-menu";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_HREF,
  whatsappUrl,
} from "@/lib/contact";
import s from "./launch.module.css";
import c from "./premium-home.module.css";

export function LaunchHeader({ home = false }: { home?: boolean }) {
  const start = home ? "" : "/";
  const links = (
    <>
      <Link prefetch={false} href={start + "#prendas"}>Prendas</Link>
      <Link prefetch={false} href={home ? "#precios" : "/precios"}>Precios</Link>
      <Link prefetch={false} href={home ? "#inspiracion" : "/disenos"}>Diseños</Link>
      <Link prefetch={false} href={start + "#como-funciona"}>Cómo funciona</Link>
      <Link prefetch={false} href={start + "#tallas"}>Tallas</Link>
      <Link prefetch={false} className={c.quote} href="/presupuesto">Presupuesto</Link>
      <Link prefetch={false} className={c.navAction} href="/personalizador">
        Personalizar <span aria-hidden="true">↗</span>
      </Link>
    </>
  );
  return (
    <>
      <a className={s.skip} href="#contenido">
        Saltar al contenido
      </a>
      <header className={c.masthead} data-home={home || undefined}>
        <div className={`${s.header} ${s.wrap}`}>
          <Link prefetch={false} className={`${s.brand} ${c.mark}`} href="/">
            <BearMark />
            <b aria-hidden="true">TSG</b>
            <span className="sr-only">Tu Sudadera en Grupo · Inicio</span>
          </Link>
          <nav className={s.nav} aria-label="Principal">{links}</nav>
          <MobileMenu>{links}</MobileMenu>
        </div>
      </header>
    </>
  );
}
export function LaunchFooter() {
  return (
    <footer className={`${s.footer} ${s.wrap}`}>
      <div>
        <Link prefetch={false} href="/" className={s.brand}><BearMark /><strong>{BRAND.name}</strong></Link>
        <p>Vuestra historia, para llevarla puesta.</p>
      </div>
      <nav aria-label="Contacto y condiciones">
        <Link prefetch={false} href="/sudaderas-personalizadas">Sudaderas personalizadas</Link>
        <Link prefetch={false} href="/camisetas-personalizadas">Camisetas personalizadas</Link>
        <Link prefetch={false} href="/precios">Precios de sudaderas y camisetas</Link>
        <Link prefetch={false} href="/disenos">Diseños</Link>
        <Link prefetch={false} href="/#preguntas">Preguntas frecuentes</Link>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
        <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
          WhatsApp ↗
        </a>
        <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
          Instagram ↗
        </a>
        <Link prefetch={false} href="/condiciones">Condiciones y aviso legal</Link>
        <Link prefetch={false} href="/privacidad">Privacidad</Link>
        <Link prefetch={false} href="/cookies">Cookies</Link>
      </nav>
    </footer>
  );
}
