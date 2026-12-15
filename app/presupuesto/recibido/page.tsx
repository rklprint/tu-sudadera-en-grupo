"use client";

import { WhatsAppLink } from "@/app/_components/whatsapp-link";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FlowFooter, FlowHeader, FlowSteps } from "@/app/_components/flow-shell";

function QuoteReceivedContent() {
  const query = useSearchParams();
  const value = query.get("ref");
  const reference = value ? value.toUpperCase().slice(0, 40) : "";
  const [verifiedReference, setVerifiedReference] = useState("");
  const [checkedReference, setCheckedReference] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    if (!/^TSG-\d{6}-[A-F0-9]{8}$/.test(reference)) {
      clearTimeout(timeout);
      return;
    }
    fetch(`/api/pedidos/${encodeURIComponent(reference)}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("not confirmed");
        const receipt = await response.json();
        if (receipt.code === reference && (receipt.kind === "quote" || receipt.kind === "approved")) setVerifiedReference(reference);
      }).catch(() => undefined).finally(() => { clearTimeout(timeout); setCheckedReference(reference); });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [reference]);

  if (verifiedReference !== reference || !reference) {
    const checking = /^TSG-\d{6}-[A-F0-9]{8}$/.test(reference) && checkedReference !== reference;
    return <main className="flow-page received-page"><FlowHeader current="quote" /><section className="received-card"><p className="flow-eyebrow">Estado de la solicitud</p><h1>{checking ? "Comprobando tu solicitud…" : "No podemos confirmar la recepción."}</h1><p role="status">{checking ? "Estamos comprobando la referencia guardada." : "Conserva tu referencia si ya la tienes y consulta con nosotros antes de volver a enviarla."}</p><div className="received-actions"><WhatsAppLink source="receipt_unverified" /><Link href="/presupuesto">Volver a la consulta</Link></div></section><FlowFooter /></main>;
  }

  return <main className="flow-page received-page">
    <FlowHeader current="quote" />
    <FlowSteps active={3} />
    <section className="received-card">
      <div className="received-badge">✓</div>
      <p className="flow-eyebrow">Solicitud registrada</p>
      <h1>Ahora empieza<br /><em>la parte buena.</em></h1>
      <p>Tu solicitud está registrada. Revisaremos la idea y contactaremos contigo para confirmar la propuesta. Guarda la referencia para consultarnos; esta confirmación no abre ningún pago.</p>
      <div className="reference-box"><span>Vuestra referencia</span><strong>{reference}</strong><small>Guardadla para consultar el estado de la solicitud.</small></div>
      <div className="received-actions"><Link className="primary-flow-action" href={`/pedido/${encodeURIComponent(reference)}`}>Consultar solicitud <span>↗</span></Link><WhatsAppLink source="presupuesto_recibido" /><Link href="/">Volver al inicio</Link></div>
      <div className="received-timeline"><div className="done"><i>✓</i><span><b>Idea recibida</b><small>Ya está registrada</small></span></div><div><i>02</i><span><b>Hablamos por WhatsApp</b><small>Diseño, cantidad y fecha</small></span></div><div><i>03</i><span><b>Aprobáis la propuesta</b><small>Precio final sin sorpresas</small></span></div><div><i>04</i><span><b>Abrimos el pedido</b><small>Tallas y pagos privados</small></span></div></div>
    </section>
    <FlowFooter />
  </main>;
}

export default function QuoteReceivedPage() {
  return <Suspense fallback={<main className="flow-page received-page"><FlowHeader current="quote" /><section className="order-loading"><i /><p>Preparando la confirmación…</p></section><FlowFooter /></main>}><QuoteReceivedContent /></Suspense>;
}
