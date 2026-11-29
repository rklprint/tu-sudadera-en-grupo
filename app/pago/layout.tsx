import { groupOrdersEnabled } from '@/lib/launch';
import Link from 'next/link';
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Estado del pago | Tu Sudadera en Grupo", robots: { index: false, follow: false } };

export default function PaymentLayout({ children }: { children: React.ReactNode }) {
  if (!groupOrdersEnabled()) return <main style={{maxWidth:640,margin:'80px auto',padding:24}}><h1>Gestionamos el pedido contigo</h1><p>Esta versión no admite pagos online. Contacta con el equipo para confirmar tu presupuesto.</p><Link href="/presupuesto">Consultar con TSG</Link></main>;
  return children;
}
