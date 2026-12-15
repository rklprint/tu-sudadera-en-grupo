export const CONTACT_EMAIL = "info@tusudaderaengrupo.es";
export const CONTACT_PHONE = "+34 641 228 861";
export const CONTACT_PHONE_HREF = "tel:+34641228861";
export const BUSINESS_WHATSAPP = "https://wa.me/34641228861";

export function businessContactEvent(link: Pick<URL, "origin" | "pathname" | "protocol">) {
  if (link.origin + link.pathname === BUSINESS_WHATSAPP) return "contact_whatsapp_clicked";
  if (link.protocol === "mailto:" && link.pathname === CONTACT_EMAIL) return "contact_email_clicked";
  return null;
}

type Inquiry = {
  product: string; quantity: string; group: string; date: string; configuration?: WhatsAppConfiguration;
};

export function inquiryMessage({ product, quantity, group, date, configuration }: Inquiry) {
  const amount = Number(quantity);
  const clean = (value: string) => value.replace(/[\r\n\t]+/g, " ").trim().slice(0, 180);
  return [
    "Hola TSG, quiero consultar una prenda para mi grupo.",
    `Prenda: ${clean(product) || "Por decidir"}`,
    `Cantidad aproximada: ${Number.isInteger(amount) && amount > 0 && amount <= 10000 ? amount : "Por confirmar"}`,
    `Grupo: ${clean(group) || "Por decidir"}`,
    `Fecha del evento: ${/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "Por confirmar"}`,
    ...(configuration && configuration.product === product ? [
      `Modelo: ${clean(configuration.model)}`,
      `Color: ${clean(configuration.color)}`,
      `Espalda: ${clean(configuration.design)}`,
      `Color del diseño: ${clean(configuration.printColor)}`,
      `Delante: ${clean(configuration.front)}`,
      `Manga: ${clean(configuration.sleeve)}`,
    ] : []),
  ].join("\n");
}

export function inquiryWhatsappUrl(inquiry: Inquiry) {
  return `${BUSINESS_WHATSAPP}?text=${encodeURIComponent(inquiryMessage(inquiry))}`;
}

export function inquiryEmailUrl(inquiry: Inquiry) {
  const subject = "Presupuesto para nuestro grupo";
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(inquiryMessage(inquiry))}`;
}

export type WhatsAppConfiguration = {
  product: string;
  model: string;
  color: string;
  quantity: number;
  design: string;
  printColor: string;
  front: string;
  sleeve: string;
};

/** Explicit fields only: never include form contact data or private order links. */
export function whatsappUrl(configuration?: WhatsAppConfiguration) {
  const clean = (value: string) => value.replace(/[\r\n\t]+/g, " ").trim().slice(0, 180);
  const message = [
    "Hola, me gustaría consultar un pedido de Tu Sudadera en Grupo.",
    ...(configuration ? [
      `Prenda: ${clean(configuration.product)} · ${clean(configuration.model)}`,
      `Color: ${clean(configuration.color)}`,
      `Cantidad: ${Number.isInteger(configuration.quantity) && configuration.quantity > 0 ? Math.min(500, configuration.quantity) : "Por confirmar"}`,
      `Espalda: ${clean(configuration.design)}`,
      `Color del diseño: ${clean(configuration.printColor)}`,
      `Delante: ${clean(configuration.front)}`,
      `Manga: ${clean(configuration.sleeve)}`,
    ] : []),
  ].join("\n");
  return `${BUSINESS_WHATSAPP}?text=${encodeURIComponent(message)}`;
}
