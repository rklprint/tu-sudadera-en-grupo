import { GarmentLookbook } from "./_components/garment-lookbook";
import Link from "next/link";
import { coverColor, DesignGallery, GarmentCard } from "./_components/catalog-presentation";
import { GroupPriceSelector } from "./_components/group-price-selector";
import c from "./_components/classic-home.module.css";
import { publicCatalog } from "@/lib/public-catalog";
import { BRAND, BRAND_FAQS } from "@/lib/brand";
import { whatsappUrl } from "@/lib/contact";
import { LaunchHeader, LaunchFooter } from "./_components/launch-shell";
import { LegacyPersonalizerLink } from "./_components/legacy-personalizer-link";
import s from "./_components/launch.module.css";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { products, reference } = await publicCatalog();
  const activeProducts = products.filter((product) => product.active);
  const featured = activeProducts.find((p) => p.category === "hoodie" && coverColor(p));

  return (
    <div className={s.site}>
      <LaunchHeader />
      <LegacyPersonalizerLink />
      <main id="contenido">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "@id": "https://tusudaderaengrupo.es/#organization",
              name: BRAND.name,
              url: "https://tusudaderaengrupo.es",
              sameAs: [BRAND.instagram],
              email: "info@tusudaderaengrupo.es",
              telephone: "+34641228861",
            }),
          }}
        />
        <section id="inicio" className={`${c.hero} ${s.wrap}`}>
          <div className={c.copy}>
            <span className={s.eyebrow}>Colegios · viajes de estudios · peñas · amigos</span>
            <h1>Sudaderas<br />personalizadas<br /><em>para grupos.</em></h1>
            <p><strong>{BRAND.promise}</strong> Sudaderas y camisetas con un diseño compartido y el nombre de cada persona.</p>
            <div className={c.actions}>
              <Link className={s.button} href="/personalizador">Ver mi diseño ↗</Link>
              <a className={c.priceLink} href="#precios"><b aria-hidden="true">↓</b><span>Calcular precio<small>Sin dejar tus datos</small></span></a>
            </div>
            <p className={c.consult}>¿Aún no lo tenéis claro? <Link href="/presupuesto">Empezar una consulta ↗</Link></p>
          </div>
          {featured && <GarmentLookbook product={featured} />}
        </section>
        <nav className={c.ribbon} aria-label="Sudaderas por tipo de grupo">
          <div>
            <Link prefetch={false} href="/sudaderas-colegios-institutos">Colegios e institutos</Link><i aria-hidden="true">✳</i>
            <Link prefetch={false} href="/sudaderas-fin-de-curso">Fin de curso</Link><i aria-hidden="true">✳</i>
            <Link prefetch={false} href="/sudaderas-viaje-estudios">Viajes de estudios</Link><i aria-hidden="true">✳</i>
            <Link prefetch={false} href="/sudaderas-penas">Peñas</Link><i aria-hidden="true">✳</i>
            <Link prefetch={false} href="/sudaderas-equipos-clubes">Equipos y clubes</Link>
          </div>
        </nav>
        <div id="presupuesto">
          <GroupPriceSelector products={activeProducts.map(({ slug, active, category, name, model, quoteOnly, priceTiers }) =>
            ({ slug, active, category, name, model, quoteOnly, priceTiers }))} reference={reference} />
        </div>
        <section id="prendas" className={`${s.section} ${s.wrap}`}>
          <div className={s.sectionHead}>
            <div>
              <h2>Elegid vuestra prenda.</h2>
            </div>
            <p>
              Elegid un color para verlo en el personalizador o comparad cuánto
              cuesta cada prenda según el tamaño del grupo.
            </p>
          </div>
          <div className={s.productGrid}>
            {activeProducts.map((p) => <GarmentCard key={p.slug} product={p} />)}
            {!activeProducts.length && <Link href="/presupuesto">Consultar modelos disponibles ↗</Link>}
          </div>
          {reference && (
            <p className={s.muted}>
              Tarifas de referencia. Confirmaremos disponibilidad y precio al
              preparar la propuesta.
            </p>
          )}
        </section>
        <section id="inspiracion" className={s.cream}>
          <div className={`${s.section} ${s.wrap}`}>
            <div className={s.sectionHead}>
              <div>
                <span className={s.eyebrow}>Una idea para empezar</span>
                <h2>
                  Diseños con
                  <br />
                  espacio para vosotros.
                </h2>
              </div>
              <Link className={s.secondary} href="/disenos">
                Ver diseños ↗
              </Link>
            </div>
            <DesignGallery products={activeProducts} limit={3} />
            <p className={s.muted} style={{ marginTop: 24 }}>
              Podéis probar una plantilla con vuestros nombres y año, o enviarnos
              la idea que habéis dibujado para el grupo.
            </p>
          </div>
        </section>
        <section id="como-funciona" className={`${s.section} ${s.wrap}`}>
          <span className={s.eyebrow}>Del primer boceto al grupo</span>
          <h2>Lo organizamos contigo.</h2>
          <div className={s.process}>
            <article>
              <b>01</b>
              <h3>Elegid y probad</h3>
              <p>
                Explorad la prenda, el color y el diseño. Si aún no sabéis la
                cantidad, podéis dejarla por confirmar.
              </p>
            </article>
            <article>
              <b>02</b>
              <h3>Revisamos la propuesta</h3>
              <p>
                Consultamos los detalles, el destino y la fecha. Antes de
                producir, aprobáis la maqueta, las tallas y el precio.
              </p>
            </article>
            <article>
              <b>03</b>
              <h3>A producir y a estrenar</h3>
              <p>
                {BRAND.delivery} {BRAND.shipping}
              </p>
            </article>
          </div>
        </section>
        <section
          id="preguntas"
          className={`${s.section} ${s.wrap} ${s.faqGrid}`}
        >
          <div>
            <span className={s.eyebrow}>Antes de decidir</span>
            <h2>
              Las dudas
              <br />
              del grupo.
            </h2>
          </div>
          <div className={s.faq}>
            {BRAND_FAQS.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="contacto" className={`${s.section} ${s.wrap}`}>
          <div className={s.contact}>
            <div>
              <span className={s.eyebrow} style={{ color: "#9ed8f4" }}>
                No hace falta tenerlo todo decidido
              </span>
              <h2>Cuéntanos qué tenéis en mente.</h2>
              <p>
                Con una idea y una forma de contactar contigo podemos empezar.
              </p>
            </div>
            <div className={s.fields}>
              <Link className={s.button} href="/presupuesto">
                Consultar presupuesto ↗
              </Link>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
                Prefiero escribir por WhatsApp ↗
              </a>
              <small>Abrir WhatsApp no envía el mensaje.</small>
            </div>
          </div>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
