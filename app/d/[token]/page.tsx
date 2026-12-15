import { createPageMetadata } from "@/lib/site";
import { LaunchHeader, LaunchFooter } from "../../_components/launch-shell";
import { SharedDesign } from "./shared-design";
import s from "../../_components/launch.module.css";
export const metadata = createPageMetadata({
  title: "Idea compartida del grupo",
  description:
    "Una vista de solo lectura de la idea de vuestro grupo. Este enlace caduca a los siete días.",
  path: "/d",
  noIndex: true,
});
export default async function SharedPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={`${s.wrap} ${s.privateMain}`}>
        <div className={s.intro}>
          <span className={s.eyebrow}>Solo lectura</span>
          <h1>Una idea para el grupo.</h1>
          <p>
            Esta copia no cambia al seguir editando. Es una vista orientativa,
            pendiente de maqueta final.
          </p>
        </div>
        <SharedDesign token={token} />
      </main>
      <LaunchFooter />
    </div>
  );
}
