import Link from "next/link";
import { DesignGallery } from "../_components/catalog-presentation";
import { publicCatalog } from "@/lib/public-catalog";
import { createPageMetadata } from "@/lib/site";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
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
          <span className={s.eyebrow}>Diseños para sudaderas y camisetas</span>
          <h1>Vuestro diseño empieza aquí.</h1>
          <p>
            Probad la X o un número con el año y los nombres de vuestra promoción.
            Para peñas y fiestas, elegid una ilustración y contadnos qué detalles queréis adaptar.
          </p>
        </div>
        <DesignGallery products={products} />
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
