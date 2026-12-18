import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { type CatalogProduct } from "@/lib/catalog";
import { storefrontColorName, storefrontPhoto } from "@/lib/storefront-photo";
import { CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_HREF } from "@/lib/contact";
import { WhatsAppLink } from "./whatsapp-link";

export function GarmentDirectory({ products }: { products: readonly CatalogProduct[] }) {
  return <section className="garment-directory" id="prendas" aria-labelledby="garments-title">
    <div className="brand-section-heading"><p className="eyebrow">Sudaderas y camisetas para grupos</p><h2 id="garments-title">La prenda cambia.<br /><em>Lo vuestro se queda.</em></h2><p>Una promoción, las fiestas del pueblo o un viaje juntos. Elegid la prenda y hacedla vuestra.</p></div>
    <div className="garment-cards">{products.filter(product => product.active).map(product => {
      const tier = product.priceTiers.find(item => item.min === 76 && item.max === 99);
      const price = !product.quoteOnly && tier?.unitPriceCents != null ? new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(tier.unitPriceCents / 100) : null;
      const color = product.colors.find(item => item.name === "Azul cielo") || product.colors[0];
      const href = `/?productSlug=${encodeURIComponent(product.slug)}&productCategory=${product.category}#personalizador`;
      return <article key={product.slug}>
        {color?.frontImage && <Link className="garment-card-image" href={href} aria-label={`Personalizar ${product.name.toLowerCase()}`}><Image unoptimized src={storefrontPhoto(color.frontImage, "front")} width={500} height={500} alt={`${product.model}, vista frontal en ${storefrontColorName(color).toLowerCase()}`} /></Link>}
        <div><span>{product.model}</span><h3>{product.category === "hoodie" ? "Vuestra sudadera" : "Vuestra camiseta"}</h3><p>{product.description}</p><strong>{price ? `Desde ${price} · 76–99 unidades` : "Presupuesto a medida"}</strong><Link href={href}>Elegir y personalizar <span aria-hidden="true">↗</span></Link></div>
      </article>;
    })}</div>
    <p className="garment-inclusions">{BRAND.inclusions} Desde 100 unidades, consultar.</p>
  </section>;
}

export function BrandContact() {
  return <section className="brand-contact" id="contacto" aria-labelledby="contact-title">
    <div><p className="eyebrow">Hablemos de vuestro grupo</p><h2 id="contact-title">¿Te ha tocado<br /><em>organizarlo?</em></h2><p>Empieza con una idea, una cantidad aproximada y vuestra fecha. No necesitas recoger todos los datos del grupo para consultarnos.</p><Link href="/presupuesto">Preparar mi consulta <span aria-hidden="true">↗</span></Link></div>
    <div className="contact-channels"><WhatsAppLink source="contact_section" /><a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">{BRAND.handle} <span aria-hidden="true">↗</span></a><p>Al abrir WhatsApp puedes revisar el mensaje antes de enviarlo.</p></div>
  </section>;
}
