import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Presupuesto de sudaderas y camisetas para grupos",
  description:
    "Pide presupuesto para las sudaderas o camisetas de vuestro grupo. Comparte el modelo, la cantidad y el diseño, o consulta tu idea por WhatsApp.",
  path: "/presupuesto",
});

export default function QuoteLayout({ children }: { children: ReactNode }) {
  return children;
}
