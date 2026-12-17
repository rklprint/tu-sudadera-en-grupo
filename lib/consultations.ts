import { activeDraft, readDraft, type DesignDraft } from "./design-draft";
export const CONSULTATION_PRIVACY_VERSION = "2026-11-consultation-v1";
const clean = (v: unknown, n: number) =>
  typeof v === "string" ? v.trim().slice(0, n) : "";
export function parseConsultation(value: unknown) {
  if (!value || typeof value !== "object")
    throw new Error("Revisa los datos de la consulta.");
  const v = value as Record<string, unknown>;
  const name = clean(v.name, 100),
    email = clean(v.email, 254).toLowerCase(),
    phone = clean(v.phone, 30);
  if (name.length < 2) throw new Error("Indica tu nombre.");
  if (!email && !phone)
    throw new Error("Indica un email o un teléfono para responderte.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("Revisa el email.");
  if (phone && !/^\+?[\d ()-]{7,30}$/.test(phone))
    throw new Error("Revisa el teléfono.");
  if (v.privacyAccepted !== true)
    throw new Error(
      "Debes aceptar el tratamiento de datos para gestionar la consulta.",
    );
  if (typeof v.requestKey !== "string" || !/^[a-f\d-]{36}$/.test(v.requestKey))
    throw new Error("Recarga el formulario e inténtalo de nuevo.");
  let design: DesignDraft | null = null;
  if (v.design !== null && v.design !== undefined) {
    design = readDraft(v.design);
    if (!design)
      throw new Error(
        "La configuración no es válida. Vuelve al personalizador.",
      );
  }
  const quantity =
    v.quantity === undefined
      ? (design?.quantity ?? null)
      : v.quantity === null || v.quantity === ""
        ? null
        : Number(v.quantity);
  if (
    quantity !== null &&
    (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000)
  )
    throw new Error(
      "La cantidad debe estar entre 1 y 10.000, o por confirmar.",
    );
  const desiredDate = clean(v.desiredDate, 10);
  if (
    desiredDate &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(desiredDate) ||
      Number.isNaN(Date.parse(desiredDate)) ||
      new Date(desiredDate).toISOString().slice(0, 10) !== desiredDate)
  )
    throw new Error("Revisa la fecha deseada.");
  if (design) design = activeDraft({ ...design, quantity });
  return {
    name,
    email,
    phone,
    quantity,
    design,
    groupName: clean(v.groupName, 120),
    desiredDate,
    destination: clean(v.destination, 180),
    notes: clean(v.notes, 3000),
    requestKey: v.requestKey,
    website: clean(v.website, 100),
    turnstileToken: clean(v.turnstileToken, 2048),
  };
}
