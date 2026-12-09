import Link from "next/link";
import { BRAND } from "@/lib/brand";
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
      <Link href="/#prendas">Prendas</Link>
      <Link href="/#precios">Precios</Link>
      <Link href="/disenos">Diseños</Link>
      <Link href="/#como-funciona">Cómo funciona</Link>
      <Link href="/presupuesto">Presupuesto</Link>
      <Link className={s.button} href="/personalizador">
        Personalizar ↗
      </Link>
    </>
  );
  return (
    <>
      <a className={s.skip} href="#contenido">
        Saltar al contenido
      </a>
      <div className={s.offerStrip}>
        <span>Precios con IVA incluido</span>
        <span>Nombre individual incluido</span>
        <span>Envío conjunto a Península incluido</span>
      </div>
      <header className={`${s.header} ${s.wrap}`}>
        <Link
          className={s.brand}
          href="/"
        >
          <span className={s.mark}>
            <i>T</i>
            <b>S</b>
            <em>G</em>
          </span>
          <span>
            Tu sudadera<small>en grupo</small>
          </span>
          <span className="sr-only">Inicio</span>
        </Link>
        <nav className={s.nav} aria-label="Principal">
          {links}
        </nav>
        <details className={s.menu}>
          <summary>Menú ☰</summary>
          <nav aria-label="Principal móvil">{links}</nav>
        </details>
      </header>
    </>
  );
}
export function LaunchFooter() {
  return (
    <footer className={`${s.footer} ${s.wrap}`}>
      <div>
        <strong>{BRAND.name}</strong>
        <p>Vuestra historia, para llevarla puesta.</p>
      </div>
      <nav aria-label="Contacto y condiciones">
        <Link href="/#precios">Calcular precio del grupo</Link>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
        <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
          WhatsApp ↗
        </a>
        <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
          Instagram ↗
        </a>
        <Link href="/condiciones">Condiciones y aviso legal</Link>
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/cookies">Cookies</Link>
      </nav>
    </footer>
  );
}
