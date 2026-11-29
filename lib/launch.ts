import { getSiteRuntimeEnv } from "./runtime-env";
export function groupOrdersEnabled() {
  return getSiteRuntimeEnv().ENABLE_GROUP_ORDERS === "true";
}
export function groupOrdersUnavailable() {
  return Response.json(
    {
      error:
        "El pedido se gestiona con el equipo. Puedes consultar por WhatsApp o solicitar presupuesto.",
    },
    {
      status: 503,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    },
  );
}
export function legalIdentity() {
  const e = getSiteRuntimeEnv();
  return e.LEGAL_OWNER && e.LEGAL_TAX_ID && e.LEGAL_ADDRESS
    ? { owner: e.LEGAL_OWNER, taxId: e.LEGAL_TAX_ID, address: e.LEGAL_ADDRESS }
    : null;
}
export function consultationsEnabled() {
  const e = getSiteRuntimeEnv();
  return (
    e.ENABLE_CONSULTATIONS === "true" &&
    Boolean(
      e.DB && e.TURNSTILE_SECRET_KEY && e.TURNSTILE_SITE_KEY && legalIdentity(),
    )
  );
}
export function sharingEnabled() {
  const e = getSiteRuntimeEnv();
  return e.ENABLE_DESIGN_SHARING === "true" && Boolean(e.DB && legalIdentity());
}
