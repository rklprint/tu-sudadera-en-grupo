import { groupOrdersEnabled } from '@/lib/launch';
import { AppToaster } from '@/app/_components/app-toaster';
import Link from 'next/link';
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tu selección privada | Tu Sudadera en Grupo",
  robots: { index: false, follow: false },
};

export default function ParticipantLayout({ children }: { children: React.ReactNode }) {
  if (!groupOrdersEnabled()) return <main style={{maxWidth:700,margin:'80px auto',padding:24}}><h1>Hablamos contigo sobre el pedido</h1><p>En esta fase, el equipo prepara y confirma la propuesta directamente contigo.</p><Link href="/presupuesto">Consultar presupuesto</Link></main>;
  return <>{children}<AppToaster /></>;
}
