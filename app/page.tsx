import Image from "next/image";
import Link from "next/link";
import { DEFAULT_CATALOG } from "@/lib/catalog";
import { publicCatalog, fromPrice } from "@/lib/public-catalog";
import { BRAND, BRAND_FAQS } from "@/lib/brand";
import { whatsappUrl } from "@/lib/contact";
import { LaunchHeader, LaunchFooter } from "./_components/launch-shell";
import { LegacyPersonalizerLink } from "./_components/legacy-personalizer-link";
import s from "./_components/launch.module.css";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { products, reference } = await publicCatalog();
  const designs = Array.from(
    new Map(
      products.flatMap((p) =>
        (p.designs || [])
          .filter((d) => d.active && d.products.includes(p.slug))
          .map((d) => [d.id, d] as const),
      ),
    ).values(),
  );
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
              Una prenda.
              <br />
              Todo lo que
              <br />
              <em>os une.</em>
            </h1>
            <p>
              Sudaderas y camisetas personalizadas para vuestro grupo. Elegid
              color, dad forma a la idea y revisad la maqueta con nosotros.
            </p>
            <div className={s.actions}>
              <Link className={s.button} href="/personalizador">
                Crea la vuestra ↗
              </Link>
              <Link className={s.secondary} href="/presupuesto">
                Consultar presupuesto
              </Link>
            </div>
            <p className={s.muted}>Nombre individual incluido · Tallas S–3XL</p>
          </div>
          <div className={s.heroArt}>
            <Image
              unoptimized
              priority
              src={DEFAULT_CATALOG[0].colors[1].frontImage!}
              alt="Sudadera azul cielo con capucha y lazo, vista frontal"
              width={1139}
              height={1381}
              sizes="(max-width: 640px) 70vw, 480px"
            />
            <Image
              unoptimized
              src={DEFAULT_CATALOG[0].colors[4].backImage!}
              alt="Sudadera azul marino, vista de espalda para personalizar"
              width={1139}
              height={1381}
              sizes="(max-width: 640px) 70vw, 480px"
            />
            <div className={s.heroLabel}>
              <strong>Vuestros colores. Vuestros nombres.</strong>Gildan 18500 ·
              Vista de producto
            </div>
          </div>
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
              <span className={s.eyebrow}>Empezamos por la prenda</span>
              <h2>
                Dos formas de
                <br />
                llevar vuestro grupo.
              </h2>
            </div>
            <p>
              9 colores y tallas de la S a la 3XL. La tarifa depende de cuántos
              seáis; los extras se muestran aparte.
            </p>
          </div>
          <div className={s.productGrid}>
            {products
              .filter((p) => p.colors.some((c) => c.frontImage))
              .map((p, i) => (
                <article className={s.productCard} key={p.slug}>
                  <Link
                    className={s.productPhoto}
                    href={`/personalizador?productSlug=${p.slug}`}
                  >
                    <Image
                      unoptimized
                      src={
                        (
                          p.colors.find((c) => c.name === "Azul cielo") ||
                          p.colors[0]
                        )?.frontImage ||
                        p.colors.find((c) => c.frontImage)!.frontImage!
                      }
                      alt={`${p.name} ${(p.colors.find((c) => c.name === "Azul cielo") || p.colors[0])?.name || ""}`}
                      width={i ? 2000 : 1139}
                      height={i ? 2000 : 1381}
                      sizes="(max-width:640px) 90vw, 560px"
                    />
                  </Link>
                  <div className={s.productInfo}>
                    <header>
                      <div>
                        <span className={s.eyebrow}>{p.model}</span>
                        <h3>{p.name}</h3>
                      </div>
                      <span className={s.price}>
                        {fromPrice(p)
                          ? `Desde ${(fromPrice(p)!.unitPriceCents! / 100).toLocaleString("es-ES")} €`
                          : "A consultar"}
                        <small>
                          {fromPrice(p)?.label || "Cantidad a medida"} prendas ·
                          IVA incl.
                        </small>
                      </span>
                    </header>
                    <div
                      className={s.swatches}
                      aria-label={`${p.colors.length} colores disponibles`}
                    >
                      {p.colors.map((c) => (
                        <i
                          key={c.name}
                          title={c.name}
                          style={{ background: c.value }}
                        />
                      ))}
                    </div>
                    <p className={s.muted}>
                      Pecho hasta A5, espalda hasta A3, nombre individual y
                      envío conjunto a una dirección en Península incluidos.
                    </p>
                    <Link
                      className={s.button}
                      href={`/personalizador?productSlug=${p.slug}`}
                    >
                      Personalizar {i ? "camiseta" : "sudadera"} ↗
                    </Link>
                    <Link
                      href={
                        i
                          ? "/camisetas-personalizadas"
                          : "/sudaderas-personalizadas"
                      }
                    >
                      Ver detalles de la prenda
                    </Link>
                  </div>
                </article>
              ))}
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
            <div className={s.designGrid}>
              {designs.slice(0, 3).map((d) => (
                <Link
                  className={s.designCard}
                  key={d.id}
                  href={`/personalizador?designStyle=${d.id}`}
                >
                  <Image
                    unoptimized
                    src={d.thumbnail!}
                    alt={`Referencia de ${d.name}`}
                    width={300}
                    height={300}
                  />
                  <span>
                    {d.name}
                    <span>↗</span>
                  </span>
                </Link>
              ))}
            </div>
            <p className={s.muted} style={{ marginTop: 24 }}>
              Podéis adaptar nombres y año o traer vuestra propia idea. Estos
              son diseños de referencia, no fotografías de pedidos entregados.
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
