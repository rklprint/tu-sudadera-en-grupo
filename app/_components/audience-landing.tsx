import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { BRAND } from "@/lib/brand";
import { publicCatalog } from "@/lib/public-catalog";
import { SITE_URL } from "@/lib/site";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { supportsLiveDesign } from "@/lib/name-layout";
import { LiveArtwork } from "./live-artwork";
import { audiencePages, type AudiencePageData } from "../_content/audiences";
import { Breadcrumbs } from "./breadcrumbs";
import { coverColor, GarmentDetails, garmentLink } from "./catalog-presentation";
import { LaunchFooter, LaunchHeader } from "./launch-shell";
import a from "./audience-landing.module.css";
import s from "./launch.module.css";

export async function AudienceLanding({ data }: { data: AudiencePageData }) {
  await connection();
  const { products, reference } = await publicCatalog();
  const productSlug = data.garmentKind === "tshirt" ? "camiseta-personalizada" : "sudadera-gildan-18500";
  const product = products.find((item) => item.active && item.slug === productSlug);
  const color = product?.colors.find((item) => item.name === data.example.color && item.frontImage)
    ?? (product && coverColor(product));
  const design = product?.designs?.find((item) => item.active && item.id === data.example.design && item.products.includes(product.slug));
  const editorUrl = product ? garmentLink(product, color?.name, design?.id) : undefined;
  const live = design && supportsLiveDesign(design.id, design.file);
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: data.label,
        description: data.metaDescription,
        url: `${SITE_URL}/${data.slug}`,
        provider: { "@id": `${SITE_URL}/#organization`, "@type": "Organization", name: BRAND.name, url: SITE_URL },
      },
      {
        "@type": "FAQPage",
        mainEntity: data.faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      },
    ],
  };

  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
        <div className={s.wrap}>
          <Breadcrumbs items={[{ name: data.label, path: `/${data.slug}` }]} />
        </div>
        <section className={`${s.hero} ${s.wrap} ${a.hero}`}>
          <div className={s.heroCopy}>
            <h1 className={a.title}>{data.title} <em>{data.titleAccent}</em></h1>
            <p>{data.lead}</p>
            <div className={s.actions}>
              {editorUrl ? <Link prefetch={false} className={s.button} href={design ? editorUrl : `${editorUrl}&side=front`}>
                {design ? `Probar «${design.name}»` : "Personalizar esta prenda"} ↗
              </Link> : <Link className={s.button} href="/presupuesto">Consultar disponibilidad ↗</Link>}
              <Link className={s.secondary} href={product
                ? `/precios?productSlug=${encodeURIComponent(product.slug)}#precios`
                : "/precios#precios"}>Calcular precio del grupo</Link>
            </div>
            {product && <Link className={s.heroPriceLink} id={data.garmentKind ? undefined : "tarifas"}
              href={data.garmentKind ? "#tarifas" : "/sudaderas-personalizadas#tarifas"}>
              Ver precios y tallas de {product.model}
            </Link>}
          </div>
          {product && color?.frontImage && (
            <figure className={`${s.audiencePhoto} ${a.photo}`}>
              <Image unoptimized priority src={storefrontPhoto(color.frontImage, "front")}
                alt={`${product.name} en ${color.name.toLocaleLowerCase("es")}, vista delantera`}
                width={product.category === "hoodie" ? 1139 : 2000} height={product.category === "hoodie" ? 1381 : 2000} />
              <figcaption className={a.caption}>
                <span>{product.model} · {color.name}</span>
                {design && <span className={a.sample}>
                  <span className={a.thumb} data-monochrome={design.preview?.recolorable || undefined}>
                    {live
                      ? <LiveArtwork style={design.id} name="NOMBRE" year="2027" names="" color="#fff" />
                      : <Image unoptimized loading="lazy" src={design.thumbnail || design.file} alt="" width={60} height={60} />}
                  </span>
                  <span><small>{live ? "Nombres de ejemplo" : "Plantilla de espalda"}</small>{design.name}</span>
                </span>}
              </figcaption>
            </figure>
          )}
        </section>

        {data.garmentKind && product && <GarmentDetails product={product} reference={reference} />}
        <section className={s.cream}>
          <div className={`${s.wrap} ${s.section}`}>
            <h2 className={a.guideTitle}>{data.guideTitle}</h2>
            <div className={a.notes}>{data.guide.map(({ title, text }) => (
              <article key={title}><h3>{title}</h3><p>{text}</p></article>
            ))}</div>
            <Link className={a.inlineLink} href="/disenos">Ver las plantillas de espalda ↗</Link>
          </div>
        </section>
        <section className={`${s.section} ${s.wrap} ${s.faqGrid}`}>
          <h2>Preguntas sobre el pedido</h2>
          <div className={s.faq}>
            {data.faq.map(({ question, answer }) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </section>
        <div className={`${s.wrap} ${a.more}`}>
          <nav aria-label="Guías relacionadas">
            <h2>Otras ideas para vuestro grupo</h2>
            <ul>{data.related.map((key) => {
              const page = audiencePages[key];
              return <li key={page.slug}><Link href={`/${page.slug}`}>{page.label} ↗</Link></li>;
            })}</ul>
          </nav>
          <div className={s.contact}>
            <div><h2>Cuéntanos vuestra idea.</h2><p>Con la cantidad aproximada y la fecha podemos empezar a preparar la propuesta.</p></div>
            <Link className={s.button} href="/presupuesto">Consultar presupuesto ↗</Link>
          </div>
        </div>
      </main>
      <LaunchFooter />
    </div>
  );
}
