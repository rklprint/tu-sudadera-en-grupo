import { createPageMetadata } from "@/lib/site";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { Personalizer } from "./personalizer";
import s from "../_components/launch.module.css";
export const metadata = createPageMetadata({
  title: "Personalizador de sudaderas y camisetas",
  description:
    "Prueba nueve colores, diseña la espalda, añade tu logo al pecho y calcula el precio de vuestro grupo. Guarda la idea y solicita una propuesta.",
  path: "/personalizador",
});
export default function PersonalizerPage() {
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <Personalizer />
      </main>
      <LaunchFooter />
    </div>
  );
}
