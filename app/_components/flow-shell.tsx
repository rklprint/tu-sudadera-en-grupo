import { LegacyStyles } from './legacy-styles';
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { BearMark } from "./bear-mark";
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from "@/lib/contact";
import { WhatsAppLink } from "@/app/_components/whatsapp-link";


export function FlowBrand() {
  return <><LegacyStyles/><BearMark /></>;
}

export function FlowHeader({ current }: { current?: "quote" | "order" }) {
  return <header className="flow-header">
    <Link className="flow-brand" href="/" aria-label="Tu Sudadera en Grupo, volver al inicio">
      <FlowBrand />
      <span><strong>Tu sudadera</strong><small>en grupo</small></span>
    </Link>
    <nav aria-label="Navegación del proceso">
      <Link className={current === "quote" ? "active" : ""} href="/presupuesto">Pedir presupuesto</Link>
      <Link href="/personalizador">Personalizar una prenda</Link>
    </nav>
    <Link className="flow-back" href="/">Volver a la web <span>↗</span></Link>
  </header>;
}

export function FlowSteps({ active }: { active: 1 | 2 | 3 | 4 }) {
  const items = ["Diseñad", "Presupuesto", "Hablamos", "Pedido privado"];
  return <div className="flow-steps" aria-label="Proceso del pedido">
    {items.map((item, index) => <div key={item} className={active === index + 1 ? "active" : active > index + 1 ? "done" : ""}>
      <i>{active > index + 1 ? "✓" : String(index + 1).padStart(2, "0")}</i><span>{item}</span>
    </div>)}
  </div>;
}

export function FlowFooter() {
  return <footer className="flow-footer">
    <Link href="/" className="flow-brand"><BearMark /><span>© 2026 Tu Sudadera en Grupo</span></Link>
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
    <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a>
    <WhatsAppLink source="flow_footer" />
    <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">{BRAND.handle}</a>
    <span><Link href="/privacidad">Privacidad</Link> · <Link href="/cookies">Cookies</Link> · Hecho para pertenecer ✦</span>
  </footer>;
}

export function FlowLoadingSkeleton({ label }: { label: string }) {
  return (
    <section className="flow-loading-skeleton" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="flow-skeleton-copy" aria-hidden="true"><i /><b /><b /><em /></div>
      <div className="flow-skeleton-card" aria-hidden="true"><i /><b /><span /><span /><span /></div>
    </section>
  );
}
