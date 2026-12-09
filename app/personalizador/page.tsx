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
          <h1>Personaliza vuestra prenda.</h1>
          <p>
            Elige sudadera o camiseta, prueba los estampados y mira cuánto cuesta para vuestro grupo.
          </p>
        </div>
        <Personalizer />
      </main>
      <LaunchFooter />
    </div>
  );
}
