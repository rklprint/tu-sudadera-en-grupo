import { createPageMetadata } from "@/lib/site";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { Personalizer } from "./personalizer";
import s from "../_components/launch.module.css";
export const metadata = createPageMetadata({
  title: "Personaliza vuestra sudadera o camiseta",
  description:
    "Prueba nueve colores, diseña la espalda, añade tu logo al pecho y calcula el precio de vuestro grupo. Guarda la idea y solicita una propuesta.",
  path: "/personalizador",
});
export default function PersonalizerPage() {
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <div className={s.intro}>
          <span className={s.eyebrow}>De vuestra idea a vuestra prenda</span>
          <h1>Hacedla vuestra.</h1>
          <p>
            Elige una prenda, prueba tu diseño y calcula el precio del grupo.
            Puedes guardar la idea en este navegador y volver a ella.
          </p>
        </div>
        <Personalizer />
      </main>
      <LaunchFooter />
    </div>
  );
}
