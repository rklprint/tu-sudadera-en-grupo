import Image from "next/image";
import Link from "next/link";
import { LaunchHeader, LaunchFooter } from "./launch-shell";
import { audiencePageList, type AudiencePageData } from "../_content/audiences";
import { connection } from "next/server";
import { publicCatalog } from "@/lib/public-catalog";
import { coverColor, GarmentDetails, garmentLink } from "./catalog-presentation";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { SITE_URL } from "@/lib/site";
import s from "./launch.module.css";
export async function AudienceLanding({ data }: { data: AudiencePageData }) {
  await connection();
  const { products, reference } = await publicCatalog();
  const product = products.find((item) => item.active && item.category === (data.garmentKind ?? "hoodie"));
  const color = product && coverColor(product);
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: data.label,
            item: `${SITE_URL}/${data.slug}`,
          },
        ],
      },
      {
        "@type": "Service",
        name: data.label,
        description: data.metaDescription,
        url: `${SITE_URL}/${data.slug}`,
        provider: {
          "@type": "Organization",
          name: "Tu Sudadera en Grupo",
          url: SITE_URL,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: data.faq.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
          }}
        />
        <section className={`${s.hero} ${s.wrap}`}>
          <div className={s.heroCopy}>
            <span className={s.eyebrow}>{data.eyebrow}</span>
            <h1 style={{ fontSize: "clamp(2.4rem,4.5vw,4.7rem)" }}>
              {data.title}
              <br />
              <em>{data.titleAccent}</em>
            </h1>
            <p>{data.lead}</p>
            <div className={s.actions}>
              {product && <Link className={s.button} href={garmentLink(product, color?.name)}>
                Probar el personalizador ↗
              </Link>}
              <Link className={s.secondary} href="/presupuesto">
                Consultar presupuesto
              </Link>
            </div>
            {product && <a className={s.heroPriceLink} href="#tarifas">Ver precios y medidas de {product.model} ↓</a>}
          </div>
          {product && color?.frontImage && <figure className={s.audiencePhoto}>
            <Image
              unoptimized
              priority
              src={storefrontPhoto(color.frontImage, "front")}
              alt={`${product.name} en ${color.name.toLowerCase()} · ${product.model}`}
              width={product.category === "hoodie" ? 1139 : 2000}
              height={product.category === "hoodie" ? 1381 : 2000}
            />
            <figcaption>{product.model} · {color.name}</figcaption>
          </figure>}
        </section>
        {product && <GarmentDetails product={product} reference={reference} />}
        <section className={`${s.section} ${s.wrap}`}>
          <h2>{data.introTitle}</h2>
          <div className={s.twoCol} style={{ marginTop: 28 }}>
            {data.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className={s.benefitGrid}>
            {data.benefits.map((b) => (
              <article key={b.title}>
                <h3>{b.title}</h3>
                <p>{b.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className={s.cream}>
          <div className={`${s.section} ${s.wrap}`}>
            <div className={s.sectionHead}>
              <div>
                <span className={s.eyebrow}>Puntos de partida</span>
                <h2>{data.ideasTitle}</h2>
              </div>
              <p>{data.ideasIntro}</p>
            </div>
            <div className={s.productGrid}>
              {data.ideas.map((i) => (
                <article className={s.aside} key={i.title}>
                  <h3>{i.title}</h3>
                  <p>{i.text}</p>
                </article>
              ))}
            </div>
            <Link
              className={s.button}
              style={{ marginTop: 28 }}
              href="/disenos"
            >
              Explorar diseños ↗
            </Link>
          </div>
        </section>
        <section className={`${s.section} ${s.wrap} ${s.faqGrid}`}>
          <h2>
            Antes de organizar
            <br />
            el pedido.
          </h2>
          <div className={s.faq}>
            {data.faq.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={`${s.section} ${s.wrap}`}>
          <div className={s.contact}>
            <div>
              <h2>Cuéntanos vuestra idea.</h2>
              <p>Podemos empezar aunque aún no tengáis diseño o cantidad.</p>
            </div>
            <Link className={s.button} href="/presupuesto">
              Consultar presupuesto ↗
            </Link>
          </div>
          <nav
            className={s.actions}
            aria-label="Otros grupos"
            style={{ marginTop: 32 }}
          >
            {audiencePageList
              .filter((p) => p.slug !== data.slug)
              .map((p) => (
                <Link key={p.slug} href={`/${p.slug}`}>
                  {p.shortLabel} ↗
                </Link>
              ))}
          </nav>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
