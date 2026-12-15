import Link from "next/link";
import { DesignGallery } from "../_components/catalog-presentation";
import { publicCatalog } from "@/lib/public-catalog";
import { createPageMetadata } from "@/lib/site";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { Breadcrumbs } from "../_components/breadcrumbs";
import s from "../_components/launch.module.css";
export const metadata = createPageMetadata({
  title: "Diseños para sudaderas y camisetas de grupo",
  description:
    "Elige una X con nombres, números de promoción o ilustraciones para peñas. Prueba colores y personaliza tu idea antes de solicitar presupuesto.",
  path: "/disenos",
});
export const dynamic = "force-dynamic";
export default async function DesignsPage() {
  const { products } = await publicCatalog();
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={`${s.wrap} ${s.privateMain}`}>
        <div className={s.intro}>
          <Breadcrumbs items={[{ name: "Diseños", path: "/disenos" }]} />
          <h1>Diseños para sudaderas y camisetas de grupo.</h1>
          <p>
            Elegid una plantilla y la prenda en la que queréis verla. En el personalizador podéis cambiar el color, revisar el estampado de cerca y calcular el precio del grupo.
          </p>
        </div>
        <DesignGallery products={products} grouped />
        <div className={s.notice} style={{ marginTop: 32 }}>
          ¿Ya tenéis una idea propia?{" "}
          <Link href="/presupuesto">Cuéntanosla</Link>. Antes de producir,
          revisaremos el archivo y os enviaremos una maqueta para aprobarla.
        </div>
      </main>
      <LaunchFooter />
    </div>
  );
}
