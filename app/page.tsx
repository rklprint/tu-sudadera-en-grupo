import Link from "next/link";
import { homepageMetadata } from "@/lib/site";
import { publicCatalog } from "@/lib/public-catalog";
import { storefrontPhoto } from "@/lib/storefront-photo";
import { BRAND_FAQS } from "@/lib/brand";
import { whatsappUrl } from "@/lib/contact";
import { SiteIdentity } from "./_components/site-identity";
import { LaunchHeader, LaunchFooter } from "./_components/launch-shell";
import { LegacyPersonalizerLink } from "./_components/legacy-personalizer-link";
import { DesignGallery, GarmentCard } from "./_components/catalog-presentation";
import { GroupPriceSelector } from "./_components/group-price-selector";
import { SizeGuide } from "./_components/size-guide";
import { InteractiveHero } from "./_components/interactive-hero";
import { GroupRibbon } from "./_components/group-ribbon";
import { GroupStory } from "./_components/group-story";
import s from "./_components/launch.module.css";
import c from "./_components/premium-home.module.css";

export const dynamic = "force-dynamic";
export const metadata = homepageMetadata;

export default async function Home() {
  const { products, reference } = await publicCatalog();
  const activeProducts = products.filter((product) => product.active);
  const featured = activeProducts.find((product) => product.category === "hoodie"
    && product.colors.some((color) => color.frontImage && color.backImage));
  const first = featured?.colors.find(color => color.slug === "azul-marino" && color.frontImage && color.backImage)?.backImage;
  const small = first && storefrontPhoto(first, "back");
  const large = first && storefrontPhoto(first, "back", 1200);

  return (
    <div className={s.site}>
      {small && <link rel="preload" as="image" fetchPriority="high" href={small} media={large !== small ? "(width < 1024px)" : undefined} />}
      {large && large !== small && <link rel="preload" as="image" fetchPriority="high" href={large} media="(min-width: 1024px)" />}
      <LaunchHeader home />
      <LegacyPersonalizerLink />
      <main id="contenido" className={c.home}>
        <SiteIdentity />
        <InteractiveHero product={featured} />
        <GroupRibbon />
        <div id="presupuesto">
          <GroupPriceSelector products={activeProducts} reference={reference} />
        </div>
        <GroupStory products={activeProducts} reference={reference} />
        <section id="inspiracion" aria-labelledby="gallery-heading" className={c.gallery} tabIndex={-1}>
          <div className={`${s.section} ${s.wrap}`}>
            <div className={s.sectionHead}>
              <h2 id="gallery-heading">Un diseño, <em>mil historias.</em></h2>
              <Link prefetch={false} className={s.secondary} href="/disenos">Ver todos los diseños ↗</Link>
            </div>
            <DesignGallery products={activeProducts} />
          </div>
        </section>
        <section id="prendas" aria-labelledby="products-heading" className={`${s.section} ${s.wrap} ${c.products}`}>
          <div className={s.sectionHead}>
            <h2 id="products-heading">Elegid vuestra <em>prenda.</em></h2>
            <p>Un mismo diseño para el grupo, un nombre distinto para cada uno. Probad los colores y elegid dónde estampar vuestra idea.</p>
          </div>
          <div className={s.productGrid}>
            {activeProducts.map((p) => <GarmentCard key={p.slug} product={p} />)}
            {!activeProducts.length && <Link prefetch={false} href="/presupuesto">Consultar modelos disponibles ↗</Link>}
          </div>
          {reference && <p className={s.muted}>Tarifas de referencia. Confirmaremos disponibilidad y precio al preparar la propuesta.</p>}
          <div className={c.finishes}>
            <div><h3>Pecho</h3><p>Iniciales, coordenadas o vuestro logo. La impresión en DTF hasta A5 está incluida.</p></div>
            <div><h3>Espalda</h3><p>El año de la promoción, los nombres de la clase o el dibujo de la peña. DTF hasta A3 incluido.</p></div>
            <div><h3>Manga</h3><p>Añadid una bandera o un logo. Veréis el suplemento o la opción de consultar el bordado en el editor.</p></div>
          </div>
        </section>
        {!!activeProducts.length && <section id="tallas" aria-labelledby="sizes-heading" className={c.sizes}>
          <div className={`${s.section} ${s.wrap}`}>
            <div>
              <h2 id="sizes-heading">¿Qué talla <em>me pido?</em></h2>
              <p>Busca una prenda que te quede bien, extiéndela sobre la mesa y compara su ancho y largo con estas medidas.</p>
            </div>
            <div>{activeProducts.map((p) => <SizeGuide key={p.slug} model={p.model} sizes={p.sizes} />)}</div>
          </div>
        </section>}
        <section id="preguntas" aria-labelledby="faq-heading" className={`${s.section} ${s.wrap} ${s.faqGrid} ${c.questions}`}>
          <h2 id="faq-heading">Las dudas <em>del grupo.</em></h2>
          <div className={s.faq}>
            {BRAND_FAQS.map((f) => (
              <details key={f.question}>
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="contacto" className={c.closing}>
          <div className={s.wrap}>
            <h2>Vuestra historia, <em>para llevarla puesta.</em></h2>
            <div>
              <Link prefetch={false} className={c.primary} href="/personalizador">Diseñar mi prenda <span aria-hidden="true">↗</span></Link>
              <Link prefetch={false} href="/presupuesto">Consultar presupuesto ↗</Link>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" data-contact-source="contact_section">Hablar por WhatsApp ↗</a>
              <small>Podrás revisar el mensaje antes de enviarlo.</small>
            </div>
          </div>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
