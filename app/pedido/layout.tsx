import { groupOrdersEnabled } from '@/lib/launch';
import { AppToaster } from '@/app/_components/app-toaster';
import Link from 'next/link';
import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Acceso privado al pedido",
  description:
    "Acceso privado para consultar tallas, personalizaciones, pagos y estado de un pedido aprobado.",
  path: "/pedido",
  noIndex: true,
});

export default function OrderLayout({ children }: { children: ReactNode }) {
  if (!groupOrdersEnabled()) return <main style={{maxWidth:700,margin:'80px auto',padding:24}}><h1>Hablamos contigo sobre el pedido</h1><p>En esta fase, el equipo prepara y confirma la propuesta directamente contigo.</p><Link href="/presupuesto">Consultar presupuesto</Link></main>;
  return <>{children}<AppToaster /></>;
}
