import Image from "next/image";
import Link from "next/link";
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
      <main id="contenido" className={`${s.wrap} ${s.privateMain}`}>
        <div className={s.intro}>
          <span className={s.eyebrow}>El punto de partida</span>
          <h1>Vuestro diseño empieza aquí.</h1>
          <p>
            Personalizad nombres y año en la X y los números. Las ilustraciones
            de fiestas son referencias: concretaremos los cambios en la maqueta.
          </p>
        </div>
        <div className={s.designGrid}>
          {designs.map((d) => (
            <Link
              className={s.designCard}
              key={d.id}
              href={`/personalizador?designStyle=${d.id}`}
            >
              <Image
                unoptimized
                src={d.thumbnail!}
                alt={`Diseño de referencia: ${d.name}`}
                width={350}
                height={350}
              />
              <span>
                {d.name}
                <span>Probar ↗</span>
              </span>
            </Link>
          ))}
        </div>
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
