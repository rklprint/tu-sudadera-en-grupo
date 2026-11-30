import Image from "next/image";
import Link from "next/link";
import { coverColor, DesignGallery, GarmentCard, garmentLink } from "./_components/catalog-presentation";
import { storefrontPhoto } from "@/lib/storefront-photo";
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
  const featured = activeProducts.find((p) => p.featured && coverColor(p)) ?? activeProducts.find((p) => coverColor(p));
  const cover = featured && coverColor(featured);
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
        <section className={`${s.hero} ${s.wrap}`}>
          <div className={s.heroCopy}>
            <span className={s.eyebrow}>
              Colegios · promociones · peñas · equipos
            </span>
            <h1>
              Sudaderas y camisetas
              <br />
              <em>para vuestro grupo.</em>
            </h1>
            <p>
              Una X con los nombres de la clase, el escudo del equipo o un dibujo
              de vuestras fiestas. Probadlo sobre la prenda antes de pedir presupuesto.
            </p>
            <div className={s.actions}>
              <Link className={s.button} href="/personalizador">
                Crea la vuestra ↗
              </Link>
              <Link className={s.secondary} href="/presupuesto">
                Consultar presupuesto
              </Link>
            </div>
            <a className={s.heroPriceLink} href="#prendas">Comparar prendas y precios por cantidad ↓</a>
          </div>
          {featured && cover?.frontImage && (
            <figure className={s.studioPair}>
              <div className={s.studioViews}>
                <Image unoptimized priority src={storefrontPhoto(cover.frontImage, "front")}
                  alt={`${featured.name} en ${cover.name.toLowerCase()}, de frente`}
                  width={featured.category === "hoodie" ? 1139 : 2000} height={featured.category === "hoodie" ? 1381 : 2000}
                  sizes="(max-width:640px) 54vw, 360px" />
                {cover.backImage && <Image unoptimized src={storefrontPhoto(cover.backImage, "back")}
                  alt={`${featured.name} en el mismo color, de espalda`}
                  width={featured.category === "hoodie" ? 1139 : 2000} height={featured.category === "hoodie" ? 1381 : 2000}
                  sizes="(max-width:640px) 36vw, 240px" />}
              </div>
              <figcaption><div><strong>{featured.model}</strong><span>{cover.name} · {cover.backImage ? "Frente y espalda" : "Vista frontal"}</span></div>
                <Link href={garmentLink(featured, cover.name)} aria-label={`Probar ${featured.name.toLowerCase()} en ${cover.name.toLowerCase()}`}>Probar ↗</Link>
              </figcaption>
            </figure>
          )}
        </section>
        <div className={`${s.facts} ${s.wrap}`}>
          <span>↗ DTF en pecho y espalda</span>
          <span>✦ Nombre individual</span>
          <span>✓ Maqueta antes de producir</span>
          <span>↗ Envío conjunto a Península</span>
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
