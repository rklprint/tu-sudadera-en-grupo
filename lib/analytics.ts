import { acquisitionSource } from "./acquisition";

export const PRODUCT_EVENTS = [
  "site_visit",
  "instagram_visit",
  "homepage_viewed",
  "hero_interaction",
  "story_step",
  "calculator_used",
  "gallery_selected",
  "color_compare",
  "consultation_prepared",
  "personalizador_started",
  "personalizador_step",
  "design_shared",
  "design_share_whatsapp_clicked",
  "producto_selected",
  "producto_viewed",
  "color_selected",
  "talla_selected",
  "personalizacion_added",
  "archivo_uploaded",
  "personalizador_completed",
  "presupuesto_started",
  "presupuesto_submitted",
  "presupuesto_recorded",
  "grupo_created",
  "grupo_private_page_viewed",
  "participant_started",
  "participant_registered",
  "participant_edited",
  "checkout_started",
  "payment_method_selected",
  "payment_started",
  "payment_completed",
  "payment_failed",
  "bank_transfer_selected",
  "order_completed",
  "contact_whatsapp_clicked",
  "contact_email_clicked",
] as const;

export type ProductEvent = (typeof PRODUCT_EVENTS)[number];
type SafeValue = string | number | boolean;
type SafeProperties = Record<string, SafeValue | null | undefined>;

const PUBLIC_PAGES = new Set([
  "home", "personalizador", "presupuesto", "disenos", "instagram", "precios",
  "sudaderas-personalizadas", "sudaderas-viaje-estudios", "camisetas-personalizadas",
  "sudaderas-colegios-institutos", "sudaderas-penas", "sudaderas-fin-de-curso", "sudaderas-equipos-clubes",
]);

const PROPERTY_VALUES: Record<string, readonly string[]> = {
  design_style: ["x", "number27", "number10", "colegas", "torredonjimeno", "tarragona"],
  product_type: ["hoodie", "tshirt"],
  product_slug: ["sudadera-gildan-18500", "camiseta-personalizada"],
  color: ["Granate", "Azul cielo", "Rosa", "Azul petróleo", "Azul marino", "Gris", "Gris oscuro", "Verde oliva", "Verde botella", "Negro"],
  size: ["XS", "S", "M", "L", "XL", "2XL", "3XL"],
  placement: ["front", "back", "sleeve"],
  extra_type: ["pecho-coordenadas-bordadas", "manga-dtf", "manga-bandera-bordada", "pecho-logo-bordado", "manga-logo-bordado"],
  group_type: ["Colegio o instituto", "Universidad o promoción", "Peña o fiestas", "Equipo o club", "Viaje o evento", "Grupo de amigos", "Otro"],
  payment_method: ["card", "bizum", "transfer"],
  payment_status: ["complete", "confirmed", "failed"],
  amount_bucket: ["under_50", "50_199", "200_499", "500_plus"],
  source: [
    "instagram", "direct_or_other", "organic_search", "homepage", "public_page", "footer", "consultation",
    "quick_inquiry", "shared_design", "receipt_unverified", "presupuesto_recibido", "contact_section",
    "flow_footer", "private_link", "email_edit_link", "participant", "remaining", "personalizer",
  ],
};

export function publicPage(pathname: string): string | undefined {
  if (pathname === "/") return "home";
  const page = pathname.replace(/^\/|\/$/g, "");
  return page !== "home" && PUBLIC_PAGES.has(page) ? page : undefined;
}

export function sanitizedProperties(properties: SafeProperties = {}) {
  const safe: Record<string, SafeValue> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (key === "quantity" || key === "step") {
      const limit = key === "step" ? 5 : 5000;
      if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= limit) safe[key] = value;
    } else if (typeof value === "string") {
      const allowed = key === "page" ? PUBLIC_PAGES.has(value) : Object.hasOwn(PROPERTY_VALUES, key) && PROPERTY_VALUES[key].includes(value);
      if (allowed) safe[key] = value;
    }
  }
  return safe;
}

let visitId: string | undefined;
let visitedPublicPage = false;

function send(event: ProductEvent, properties: SafeProperties, distinctId: string) {
  const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com").replace(/\/$/, "");
  // Use only explicit events. The browser must never attach the current (possibly private) URL.
  return fetch(host + "/i/v0/e/", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    signal: AbortSignal.timeout(2000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.NEXT_PUBLIC_POSTHOG_KEY,
      event,
      distinct_id: distinctId,
      timestamp: new Date().toISOString(),
      properties: { ...sanitizedProperties(properties), $process_person_profile: false, $geoip_disable: true },
    }),
  }).catch(() => undefined);
}

function browserId() {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  const privacy = window.navigator as Navigator & { globalPrivacyControl?: boolean };
  if (privacy.doNotTrack === "1" || privacy.globalPrivacyControl || !window.crypto?.randomUUID) return;
  return visitId ??= window.crypto.randomUUID();
}

// Run before editor/contact events too, including direct entry before React mounts the root effect.
export function recordPublicVisit() {
  const id = browserId();
  if (!id || visitedPublicPage) return;
  const page = publicPage(window.location.pathname);
  if (!page) return;
  visitedPublicPage = true;
  const source = acquisitionSource(window.location.search, document.referrer);
  void send("site_visit", { source, page }, id);
  if (source === "instagram") void send("instagram_visit", { source }, id);
  if (page === "home") void send("homepage_viewed", { source }, id);
}

export async function trackProductEvent(event: ProductEvent, properties: SafeProperties = {}) {
  const id = browserId();
  if (!id) return;
  recordPublicVisit();
  await send(event, properties, id);
}

export async function trackServerProductEvent(event: ProductEvent, properties: SafeProperties = {}) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  await send(event, properties, crypto.randomUUID());
}
