"use client";

import { useState } from "react";
import { trackProductEvent } from "@/lib/analytics";
import { inquiryWhatsappUrl, type WhatsAppConfiguration } from "@/lib/contact";

/** A message preparer, not a submitted quote. No contact details or files are collected. */
export function QuickInquiry({ configuration, initialGroup }: { configuration?: WhatsAppConfiguration; initialGroup?: string | null }) {
  const [product, setProduct] = useState(configuration?.product || "Por decidir");
  const [quantity, setQuantity] = useState(configuration ? String(configuration.quantity) : "");
  const groups = ["Por decidir", "Colegio o instituto", "Universidad o promoción", "Peña o fiestas", "Equipo o club", "Grupo de amigos", "Viaje o evento", "Otro"];
  const [group, setGroup] = useState(groups.includes(initialGroup || "") ? initialGroup! : "Por decidir");
  const [date, setDate] = useState("");
  const messageUrl = inquiryWhatsappUrl({ product, quantity, group, date, configuration });

  return <section className="quick-inquiry" aria-labelledby="inquiry-title">
    <p className="flow-eyebrow">Empezamos con lo que tengas</p>
    <h2 id="inquiry-title">Una idea basta para hablar.</h2>
    <p>No necesitas tener el diseño ni la lista de tallas. Prepara una consulta y envíanosla desde WhatsApp.</p>
    <div className="form-grid">
      <label><span>¿Qué prenda os interesa?</span><select value={product} onChange={event => setProduct(event.target.value)}><option>Por decidir</option><option>Sudadera</option><option>Camiseta</option><option>Sudaderas y camisetas</option></select></label>
      <label><span>Cantidad aproximada (opcional)</span><input type="number" min="1" max="5000" inputMode="numeric" value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="Por confirmar" /></label>
      <label><span>Tipo de grupo (opcional)</span><select value={group} onChange={event => setGroup(event.target.value)}>{groups.map(item => <option key={item}>{item}</option>)}</select></label>
      <label><span>Fecha del evento (opcional)</span><input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
    </div>
    {configuration && <p className="inquiry-context">El mensaje incluye el diseño y el color que has elegido. Si cambias de prenda, lo indicaremos como una nueva consulta.</p>}
    <a className="primary-flow-action" href={messageUrl} target="_blank" rel="noopener noreferrer" onClick={() => void trackProductEvent("contact_whatsapp_clicked", { source: "quick_inquiry" })}>Continuar en WhatsApp <span aria-hidden="true">↗</span></a>
    <p className="inquiry-notice">Se abrirá un mensaje editable. Tu consulta solo se envía cuando pulses Enviar en WhatsApp.</p>
  </section>;
}
