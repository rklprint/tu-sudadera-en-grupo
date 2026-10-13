import Image from "next/image";
import Link from "next/link";
import { FlowHeader, FlowFooter } from "@/app/_components/flow-shell";
import { QuickInquiry } from "@/app/_components/quick-inquiry";
import { BRAND } from "@/lib/brand";
import { CORE_COLORS } from "@/lib/catalog";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({ title: "Vuestra historia, para llevarla puesta", description: "Sudaderas y camisetas para vuestro grupo. Explora las prendas, elige un diseño o empieza una consulta aunque aún no sepáis cuántos sois.", path: "/instagram" });

export default function InstagramLanding() {
  return <main className="flow-page instagram-page">
    <FlowHeader />
    <section className="instagram-intro"><div><p className="flow-eyebrow">{BRAND.handle}</p><h1>Vuestra historia,<br /><em>para llevarla puesta.</em></h1><p>Sudaderas y camisetas para promociones, peñas, colegios, equipos y amigos. Con un diseño compartido y el nombre de cada persona.</p><Link className="primary-flow-action" href="#consulta">Consultar para mi grupo <span aria-hidden="true">↗</span></Link></div><Image unoptimized src={CORE_COLORS[1].frontImage!} width={570} height={691} alt="Sudadera azul cielo, base para personalizar" priority /></section>
    <nav className="instagram-shortcuts" aria-label="Encuentra lo que has visto en Instagram">
      <Link href="/#prendas">Prendas y precios <span>01 ↗</span></Link><Link href="/#inspiracion">Diseños de referencia <span>02 ↗</span></Link><Link href="/#como-funciona">Cómo pedir <span>03 ↗</span></Link><Link href="/#preguntas">Resolver dudas <span>04 ↗</span></Link>
    </nav>
    <p className="instagram-terms">{BRAND.inclusions} {BRAND.delivery}</p>
    <div id="consulta"><QuickInquiry /></div>
    <FlowFooter />
  </main>;
}
