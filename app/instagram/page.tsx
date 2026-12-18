import Image from "next/image";
import Link from "next/link";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { publicCatalog } from "@/lib/public-catalog";
import { storefrontColorName, storefrontPhoto } from "@/lib/storefront-photo";
import { BRAND } from "@/lib/brand";
import { whatsappUrl } from "@/lib/contact";
import { createPageMetadata } from "@/lib/site";
import s from "../_components/launch.module.css";
export const metadata = createPageMetadata({
  title: "Sudaderas y camisetas de grupo en Instagram",
  description:
    "¿Venís de Instagram? Elegid una sudadera o camiseta para vuestro grupo, probad los diseños de la web y consultad vuestro pedido por WhatsApp.",
  path: "/instagram",
});
export const dynamic = "force-dynamic";
export default async function InstagramLanding() {
  const { products } = await publicCatalog();
  const product = products.find(p => p.active && p.category === "hoodie" && p.colors.some(c => c.frontImage));
  const color = product?.colors.find(c => c.slug === "azul-cielo" && c.frontImage) ?? product?.colors.find(c => c.frontImage);
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <section className={s.hero}>
          <div className={s.heroCopy}>
            <span className={s.eyebrow}>{BRAND.handle}</span>
            <h1>
              Vuestra historia,
              <br />
              <em>para llevarla puesta.</em>
            </h1>
            <p>
              Sudaderas y camisetas para promociones, peñas, colegios y equipos.
              Con vuestro diseño y el nombre de cada persona.
            </p>
            <div className={s.actions}>
              <Link
                className={s.button}
                href="/personalizador?utm_source=instagram"
              >
                Probar el personalizador ↗
              </Link>
              <Link
                className={s.secondary}
                href="/presupuesto?utm_source=instagram"
              >
                Consultar para mi grupo
              </Link>
            </div>
          </div>
          {product && color?.frontImage && <Image
            unoptimized
            fetchPriority="high"
            loading="eager"
            src={storefrontPhoto(color.frontImage, "front")}
            width={800}
            height={800}
            alt={`${product.model} en ${storefrontColorName(color).toLocaleLowerCase("es")}, base para personalizar`}
            style={{ width: "100%", height: "auto" }}
          />}
        </section>
        <nav
          className={s.productGrid}
          aria-label="Encuentra lo que has visto en Instagram"
        >
          <Link className={s.aside} href="/?utm_source=instagram#inicio">
            Probar colores ↗
          </Link>
          <Link className={s.aside} href="/?utm_source=instagram#precios">
            Calcular el precio ↗
          </Link>
          <Link className={s.aside} href="/?utm_source=instagram#inspiracion">
            Elegir diseño ↗
          </Link>
          <Link className={s.aside} href="/#como-funciona">
            Cómo pedir ↗
          </Link>
          <Link className={s.aside} href="/#preguntas">
            Resolver dudas ↗
          </Link>
        </nav>
        <section className={s.section}>
          <h2>Con una idea basta para hablar.</h2>
          <p>
            {BRAND.inclusions} {BRAND.delivery}
          </p>
          <a
            className={s.button}
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
          >
            Preparar mensaje en WhatsApp ↗
          </a>
          <p className={s.muted}>
            Tu consulta solo se envía cuando pulses Enviar en WhatsApp.
          </p>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
