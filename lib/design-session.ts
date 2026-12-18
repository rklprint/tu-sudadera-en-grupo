"use client";

import { useSyncExternalStore } from "react";
import type { CatalogProduct } from "./catalog";
import { DEFAULT_EXTRAS } from "./customization-catalog";
import { activeDraft, DEFAULT_DRAFT, DRAFT_KEY, draftFromQuery, readDraft, storedDraft, type DesignDraft } from "./design-draft";
import { trackProductEvent } from "./analytics";

// One per browser tab. Deliberately excludes all the contact form fields.
const SESSION_KEY = "tsg.studio.session.v1";
const ORIGINAL_KEY = "tsg.studio.original.v1";
const CONSULT_KEY = "tsg.consult.design";
type Session = { draft: DesignDraft; quantityChosen: boolean; inkChosen: boolean };
let state: Session | null | undefined;
let original: Session | null | undefined;
let consultation: DesignDraft | null | undefined;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  function restore(e: PageTransitionEvent) {
    if (!e.persisted) return;
    state = undefined;
    original = undefined;
    consultation = undefined;
    listener();
  }
  window.addEventListener("pageshow", restore);
  return () => { listeners.delete(listener); window.removeEventListener("pageshow", restore); };
}
function readSession(key: string) {
  try {
    const raw = JSON.parse(sessionStorage.getItem(key) || "null");
    const draft = readDraft(raw?.draft);
    return draft ? {
      draft,
      quantityChosen: raw.quantityChosen === true || draft.quantity === null,
      inkChosen: raw.inkChosen === true || (raw.inkChosen === undefined && draft.printColor !== DEFAULT_DRAFT.printColor),
    } : null;
  } catch { return null; }
}
function session() {
  if (typeof window === "undefined") return null;
  if (state === undefined) state = readSession(SESSION_KEY);
  return state;
}
function savedOriginal() {
  if (typeof window === "undefined") return null;
  if (original === undefined) original = readSession(ORIGINAL_KEY);
  return original;
}
export function hasPersonalDesign(draft: DesignDraft | null, inkChosen: boolean) {
  return Boolean(draft && (inkChosen || draft.rendering === "reference" || draft.names || draft.name ||
    draft.year !== DEFAULT_DRAFT.year || draft.frontLogo || draft.frontType !== DEFAULT_DRAFT.frontType ||
    draft.frontText !== DEFAULT_DRAFT.frontText || draft.frontTexts?.name ||
    (draft.frontTexts && draft.frontTexts.coordinates !== DEFAULT_DRAFT.frontText) ||
    draft.frontTechnique !== DEFAULT_DRAFT.frontTechnique || draft.sleeveFlag !== "none" ||
    draft.sleeveDetail || draft.sleeveTechnique !== DEFAULT_DRAFT.sleeveTechnique));
}
export function useOriginalDesign() {
  return useSyncExternalStore(subscribe, () => Boolean(savedOriginal()), () => false);
}
export function restoreOriginalDesign() {
  const saved = savedOriginal();
  if (!saved) return null;
  original = null;
  try { sessionStorage.removeItem(ORIGINAL_KEY); } catch { /* Optional storage */ }
  return publish(saved.draft, saved.quantityChosen, saved.inkChosen);
}
const current = () => session()?.draft ?? null;
const hasAmount = () => session()?.quantityChosen ?? false;
const hasInk = () => session()?.inkChosen ?? false;
export function useDesignSession() {
  return useSyncExternalStore(subscribe, current, () => null);
}
export function useQuantityChosen() {
  return useSyncExternalStore(subscribe, hasAmount, () => false);
}
export function useInkChosen() {
  return useSyncExternalStore(subscribe, hasInk, () => false);
}
function publish(draft: DesignDraft, quantityChosen: boolean, inkChosen: boolean) {
  if (typeof window === "undefined") return draft;
  state = { draft, quantityChosen, inkChosen };
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(state)); }
  catch { /* The in-memory copy still works for client-side navigation. */ }
  for (const listener of listeners) listener();
  return draft;
}
export function updateSession(patch: Partial<DesignDraft>, exampleInk?: string) {
  // The storefront can suggest a contrasting ink until a visitor chooses one in Studio.
  const suggestion = exampleInk && !hasInk() ? { printColor: exampleInk } : {};
  const draft = readDraft({ ...(current() || DEFAULT_DRAFT), ...suggestion, ...patch });
  if (!draft) return current() || DEFAULT_DRAFT;
  return publish(draft, hasAmount() || patch.quantity !== undefined, hasInk() || patch.printColor !== undefined);
}
export function persistEditor(draft: DesignDraft) {
  const chosen = hasAmount() || draft.quantity !== DEFAULT_DRAFT.quantity;
  publish(draft, chosen, hasInk() || draft.printColor !== (current() || DEFAULT_DRAFT).printColor);
}
export function readConsultation() {
  if (consultation !== undefined) return consultation;
  try { return consultation = readDraft(JSON.parse(sessionStorage.getItem(CONSULT_KEY) || "null")); }
  catch { return null; }
}
export function clearConsultation() {
  consultation = null;
  try { sessionStorage.removeItem(CONSULT_KEY); } catch { /* Optional storage */ }
}
export function reviseConsultation(draft: DesignDraft) {
  consultation = activeDraft(draft);
  try { sessionStorage.setItem(CONSULT_KEY, JSON.stringify(consultation)); }
  catch { /* Available until a full page reload. */ }
}
export function storeConsultation(draft: DesignDraft) {
  if (typeof window === "undefined") return false;
  persistEditor(draft);
  reviseConsultation(draft);
  void trackProductEvent("consultation_prepared", { product_slug: draft.productSlug, quantity: draft.quantity });
  return true;
}

/** Campaign parameters override just the explicitly selected options. */
export function mergeSelection(base: DesignDraft, query: URLSearchParams) {
  const parsed = draftFromQuery(query);
  if (query.has("designFields")) return parsed; // Historical snapshots are atomic.
  const next = { ...base };
  for (const field of ["productSlug", "color", "designStyle", "printColor", "frontText", "frontType",
      "frontTechnique", "sleeveFlag", "sleeveDetail", "sleeveTechnique"] as const) {
    if (query.get(field)) Object.assign(next, { [field]: parsed[field] });
  }
  if (query.has("designStyle")) next.rendering = "live";
  if (query.has("frontType") || query.has("frontText")) {
    if (next.frontType !== "logo") {
      const value = query.get("frontText") ?? base.frontTexts?.[next.frontType] ?? "";
      next.frontText = value;
      next.frontTexts = { coordinates: "", name: "", ...base.frontTexts, [next.frontType]: value };
    } else next.frontText = "";
  }
  const amount = Number(query.get("quantity"));
  if (query.get("quantity") === "pending") next.quantity = null;
  else if (Number.isInteger(amount) && amount >= 1 && amount <= 10000) next.quantity = amount;
  return readDraft(next) || base;
}
export function editorDraft(query: URLSearchParams) {
  // An entry only applies its preset once. Going back to a gallery link must not
  // undo the new colour, print or quantity chosen since entering Studio.
  if (typeof window !== "undefined") {
    const previous = current();
    if (history.state?.tsgPresetApplied && previous) return previous;
    try { history.replaceState({ ...history.state, tsgPresetApplied: true }, ""); }
    catch { /* History API may be unavailable in an embedded webview. */ }
  }
  if (query.get("edit") === "1") {
    try {
      const saved = storedDraft(localStorage.getItem(DRAFT_KEY));
      if (saved) return publish(saved, true, true);
    } catch { /* Keep the tab's work */ }
  }
  if (query.get("edit") === "consulta") {
    const saved = readConsultation();
    if (saved) {
      const original = current();
      const matches = original && JSON.stringify(activeDraft({ ...original, quantity: saved.quantity })) === JSON.stringify(activeDraft(saved));
      return publish(matches ? { ...original, quantity: saved.quantity } : saved, true, true);
    }
  }
  const previous = session();
  const demo = query.get("escena") === "1";
  if (demo && query.get("ejemplo") === "1" && previous) {
    // Keep an untouched copy, including hidden fields, cached logos and explicit choices.
    // Trying a second scene must never overwrite that copy or the 30-day local save.
    if (!savedOriginal()) {
      original = previous;
      try { sessionStorage.setItem(ORIGINAL_KEY, JSON.stringify(original)); }
      catch { /* Client navigation also works with the in-memory backup. */ }
    }
    const example = mergeSelection(DEFAULT_DRAFT, query);
    return publish({ ...example, quantity: previous.draft.quantity }, previous.quantityChosen, false);
  }
  const params = new URLSearchParams(query);
  if (demo && previous) {
    if (previous.inkChosen) params.delete("printColor");
    if (hasPersonalDesign(previous.draft, previous.inkChosen)) {
      params.delete("frontText");
      params.delete("frontType");
    }
  }
  const result = mergeSelection(previous?.draft || DEFAULT_DRAFT, params);
  return publish(result, hasAmount() || params.has("quantity"), hasInk() || (!demo && params.has("printColor")) || params.has("designFields"));
}

export function productChange(draft: DesignDraft, product: CatalogProduct): Partial<DesignDraft> | null {
  if (!product.active || !product.colors.some(c => c.name === draft.color) ||
      !product.designs?.some(d => d.id === draft.designStyle && d.active && d.products.includes(product.slug))) return null;
  const extras = product.extras ?? DEFAULT_EXTRAS;
  const available = (id: string) => extras.some(extra => extra.active && extra.id === id && extra.products.includes(product.slug));
  if (draft.frontTechnique === "embroidery" && !available(draft.frontType === "coordinates" ? "pecho-coordenadas-bordadas" : "pecho-logo-bordado")) return null;
  if (draft.sleeveFlag !== "none" && !available(draft.sleeveTechnique === "print" ? "manga-dtf" :
    draft.sleeveFlag === "custom" ? "manga-logo-bordado" : "manga-bandera-bordada")) return null;
  return { productSlug: product.slug };
}
export async function shareFingerprint(draft: DesignDraft) {
  const clean = activeDraft(readDraft(draft) || draft);
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
