import { createPageMetadata } from "@/lib/site";
import { LaunchFooter } from "../_components/launch-shell";
import { Personalizer } from "./personalizer";
import { DEFAULT_DRAFT, productForDraft } from "@/lib/design-draft";
import { storefrontPhoto } from "@/lib/storefront-photo";
import s from "../_components/launch.module.css";
import editor from "./personalizer.module.css";
export const metadata = createPageMetadata({
  title: "Personalizador de sudaderas y camisetas",
  description:
    "Prueba nueve colores, diseña la espalda, añade tu logo al pecho y calcula el precio de vuestro grupo. Guarda la idea y solicita una propuesta.",
  path: "/personalizador",
});
export default function PersonalizerPage() {
  const firstPhoto = productForDraft(DEFAULT_DRAFT)?.colors.find(c => c.name === DEFAULT_DRAFT.color)?.backImage;
  return (
    <div className={`${s.site} ${editor.studio}`}>
      {firstPhoto && <link rel="preload" as="image" href={storefrontPhoto(firstPhoto, "back")} fetchPriority="high" />}
      <a className={s.skip} href="#contenido">Saltar al personalizador</a>
      <main id="contenido" className={editor.shell}>
        <Personalizer />
      </main>
      <LaunchFooter />
    </div>
  );
}
