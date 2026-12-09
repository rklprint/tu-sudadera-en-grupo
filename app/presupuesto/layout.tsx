import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Presupuesto de sudaderas y camisetas para grupos",
  description:
    "Cuéntanos la idea de vuestro grupo, aunque aún no tengáis diseño ni cantidad. Consulta sudaderas y camisetas personalizadas por WhatsApp.",
  path: "/presupuesto",
});

export default function QuoteLayout({ children }: { children: ReactNode }) {
  return children;
}
