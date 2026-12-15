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
export function LaunchHeader() {
  const links = (
    <>
      <Link prefetch={false} href="/#prendas">Prendas</Link>
      <Link prefetch={false} href="/precios">Precios</Link>
      <Link prefetch={false} href="/disenos">Diseños</Link>
      <Link prefetch={false} href="/#como-funciona">Cómo funciona</Link>
      <Link prefetch={false} href="/presupuesto">Presupuesto</Link>
      <Link prefetch={false} className={s.button} href="/personalizador">
        Personalizar ↗
      </Link>
    </>
  );
  return (
    <>
      <a className={s.skip} href="#contenido">
        Saltar al contenido
      </a>
      <header>
        <div className={s.offerStrip}>
          <span>Precios con IVA incluido</span>
          <span>Nombre individual incluido</span>
          <span>Envío conjunto a Península incluido</span>
        </div>
        <div className={`${s.header} ${s.wrap}`}>
          <Link prefetch={false} className={s.brand} href="/">
            <BearMark />
            <span>Tu sudadera<small>en grupo</small></span>
            <span className="sr-only">Inicio</span>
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
