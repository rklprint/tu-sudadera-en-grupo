import { createPageMetadata } from "@/lib/site";
import { LaunchFooter } from "../_components/launch-shell";
import { Personalizer } from "./personalizer";
import { DEFAULT_DRAFT, PRINT_INKS } from "@/lib/design-draft";
import { publicCatalog } from "@/lib/public-catalog";
import { storefrontPhoto } from "@/lib/storefront-photo";
import s from "../_components/launch.module.css";
import editor from "./personalizer.module.css";
export const metadata = createPageMetadata({
  title: "Personalizador de sudaderas y camisetas",
  description:
    "Prueba nueve colores, diseña la espalda, añade tu logo al pecho y calcula el precio de vuestro grupo. Guarda la idea y solicita una propuesta.",
  path: "/personalizador",
});
export default async function PersonalizerPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ products, reference }, query] = await Promise.all([publicCatalog(), searchParams]);
  // Only public catalogue values enter the initial markup. User-entered text,
  // legacy fields and private session data are restored in the browser.
  const product = products.find(p => p.active && p.slug === (query.productSlug || DEFAULT_DRAFT.productSlug));
  const color = product?.colors.find(c => c.name === (query.color || DEFAULT_DRAFT.color));
  const side = query.side === "front" ? "front" : "back";
  const firstPhoto = side === "front" ? color?.frontImage : color?.backImage;
  const mobile = firstPhoto && storefrontPhoto(firstPhoto, side);
  const desktop = firstPhoto && storefrontPhoto(firstPhoto, side, 1200);
  const initialDraft = {
    ...DEFAULT_DRAFT,
    productSlug: product?.slug ?? DEFAULT_DRAFT.productSlug,
    color: color?.name ?? DEFAULT_DRAFT.color,
    printColor: PRINT_INKS.find(ink => ink.hex === query.printColor)?.hex ?? DEFAULT_DRAFT.printColor,
    designStyle: product?.designs?.find(d => d.active && d.id === query.designStyle)?.id ?? DEFAULT_DRAFT.designStyle,
  };
  return (
    <div className={`${s.site} ${editor.studio}`}>
      {mobile && <link rel="preload" as="image" href={mobile} media={desktop !== mobile ? "(width < 1024px)" : undefined} fetchPriority="high" />}
      {desktop && desktop !== mobile && <link rel="preload" as="image" href={desktop} media="(min-width: 1024px)" fetchPriority="high" />}
      <a className={s.skip} href="#contenido">Saltar al personalizador</a>
      <main id="contenido" className={editor.shell}>
        <Personalizer initialDraft={initialDraft} initialSide={side} products={reference ? undefined : products} />
      </main>
      <LaunchFooter />
    </div>
  );
}
