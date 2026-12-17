import { DEFAULT_CATALOG, type CatalogProduct } from "./catalog";
import {
  normalizePersonalizerSelection,
  type PersonalizerSelection,
} from "./commercial";

/** New previews are versioned. Historical commercial/design snapshots are never rewritten. */
export type DesignDraft = {
  version: 2;
  productSlug: string;
  color: string;
  printColor: string;
  designStyle: string;
  rendering: "live" | "reference";
  name: string;
  year: string;
  names: string;
  frontType: "coordinates" | "name" | "logo";
  frontText: string;
  frontLogo: string;
  frontTexts?: { coordinates: string; name: string };
  frontTechnique: "print" | "embroidery";
  sleeveFlag: "none" | "spain" | "community" | "country" | "custom";
  sleeveDetail: string;
  sleeveTechnique: "print" | "embroidery";
  quantity: number | null;
};
export const PRINT_INKS = [
  { name: "Blanco", hex: "#ffffff" },
  { name: "Amarillo fosforito", hex: "#eaff00" },
  { name: "Rosa fosforito", hex: "#ff2aad" },
  { name: "Negro", hex: "#17191d" },
  { name: "Azul claro", hex: "#9ed8f4" },
  { name: "Blanco roto", hex: "#f7f3e9" },
  { name: "Rojo", hex: "#ff554b" },
];
export const DRAFT_KEY = "tsg.design.v2";
export const DRAFT_LIFETIME = 30 * 24 * 60 * 60 * 1000;
export const DEFAULT_DRAFT: DesignDraft = {
  version: 2,
  productSlug: "sudadera-gildan-18500",
  color: "Azul marino",
  printColor: "#ffffff",
  designStyle: "number27",
  rendering: "live",
  name: "",
  year: "2027",
  names: "",
  frontType: "coordinates",
  frontText: "37°53′N 4°46′W",
  frontLogo: "",
  frontTexts: { coordinates: "37°53′N 4°46′W", name: "" },
  frontTechnique: "print",
  sleeveFlag: "none",
  sleeveDetail: "",
  sleeveTechnique: "print",
  quantity: 25,
};
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : "";
export function readDraft(value: unknown): DesignDraft | null {
  if (
    !value ||
    typeof value !== "object" ||
    (value as DesignDraft).version !== 2
  )
    return null;
  const d = value as Partial<DesignDraft>;
  for (const key of [
    "productSlug",
    "color",
    "printColor",
    "designStyle",
    "name",
    "year",
    "names",
    "frontText",
    "frontLogo",
    "sleeveDetail",
  ] as const)
    if (d[key] !== undefined && typeof d[key] !== "string") return null;
  if (
    d.quantity !== null &&
    (!Number.isInteger(d.quantity) ||
      Number(d.quantity) < 1 ||
      Number(d.quantity) > 10000)
  )
    return null;
  if (
    d.frontLogo &&
    !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.frontLogo)
  )
    return null;
  if ((d.frontLogo?.length ?? 0) > 350000 || (d.names?.length ?? 0) > 6000)
    return null;
  return {
    ...DEFAULT_DRAFT,
    productSlug: text(d.productSlug, 100),
    color: text(d.color, 80),
    printColor: /^#[0-9a-f]{6}$/i.test(d.printColor || "")
      ? d.printColor!
      : "#ffffff",
    designStyle: text(d.designStyle, 100),
    rendering: d.rendering === "reference" ? "reference" : "live",
    name: text(d.name, 18),
    year: text(d.year, 12),
    names: text(d.names, 6000),
    frontType:
      d.frontType === "logo" || d.frontType === "name"
        ? d.frontType
        : "coordinates",
    frontText: text(d.frontText, 60),
    frontLogo: d.frontLogo || "",
    frontTexts: {
      coordinates: text(
        d.frontTexts?.coordinates ??
          (d.frontType === "coordinates"
            ? d.frontText
            : DEFAULT_DRAFT.frontText),
        60,
      ),
      name: text(
        d.frontTexts?.name ?? (d.frontType === "name" ? d.frontText : ""),
        60,
      ),
    },
    frontTechnique: d.frontTechnique === "embroidery" ? "embroidery" : "print",
    sleeveFlag:
      d.sleeveFlag === "spain" ||
      d.sleeveFlag === "custom" ||
      d.sleeveFlag === "community" ||
      d.sleeveFlag === "country"
        ? d.sleeveFlag
        : "none",
    sleeveDetail: text(d.sleeveDetail, 120),
    sleeveTechnique:
      d.sleeveTechnique === "embroidery" ? "embroidery" : "print",
    quantity: d.quantity ?? null,
  };
}
/** Only active fields can leave the tab. Do not send cached text or a discarded image. */
export function activeDraft(d: DesignDraft): DesignDraft {
  const design = { ...d };
  delete design.frontTexts;
  if (design.frontType !== "logo") design.frontLogo = "";
  else design.frontText = "";
  if (design.sleeveFlag === "none" || design.sleeveFlag === "spain") design.sleeveDetail = "";
  if (design.sleeveFlag === "none") design.sleeveTechnique = "print";
  if (!["x", "number27", "number10"].includes(design.designStyle)) {
    design.names = "";
    design.name = "";
    design.year = "";
  }
  return design;
}

export function productForDraft(
  draft: DesignDraft,
  products: readonly CatalogProduct[] = DEFAULT_CATALOG,
) {
  return products.find((p) => p.active && p.slug === draft.productSlug);
}
export function selectionForDraft(
  d: DesignDraft,
  product: CatalogProduct,
): PersonalizerSelection {
  return normalizePersonalizerSelection({
    productSlug: product.slug,
    productCategory: product.category,
    product: product.name,
    model: product.model,
    color: d.color,
    printColor: d.printColor,
    designStyle: d.designStyle,
    designPath: "template",
    designFields: { name: d.name, year: d.year, names: d.names },
    backDesign:
      product.designs?.find((x) => x.id === d.designStyle)?.name ||
      d.designStyle,
    frontType: d.frontType,
    frontText: d.frontText,
    frontTechnique: d.frontTechnique,
    sleeveFlag: d.sleeveFlag,
    sleeveDetail: d.sleeveDetail,
    sleeveTechnique: d.sleeveTechnique,
  });
}
/** Legacy links remain readable, including fixed reference artwork. New links never put names in URLs. */
export function draftFromQuery(query: URLSearchParams): DesignDraft {
  let fields = {};
  try {
    fields = JSON.parse(query.get("designFields") || "{}");
  } catch {
    /* Legacy malformed links use empty fields. */
  }
  const old = normalizePersonalizerSelection({
    ...Object.fromEntries(query),
    designFields: fields,
  });
  const quantity = query.has("quantity") ? Number(query.get("quantity")) : 25;
  return (
    readDraft({
      ...DEFAULT_DRAFT,
      productSlug: old.productSlug || DEFAULT_DRAFT.productSlug,
      color: query.get("color") || DEFAULT_DRAFT.color,
      designStyle: query.get("designStyle") || "x",
      rendering: query.has("designFields") ? "reference" : "live",
      printColor: /^#[\da-f]{6}$/i.test(old.printColor)
        ? old.printColor
        : PRINT_INKS.find(
            (ink) =>
              ink.name ===
              ((
                {
                  "Azul cielo": "Azul claro",
                  "Amarillo flúor": "Amarillo fosforito",
                } as Record<string, string>
              )[old.printColor] || old.printColor),
          )?.hex || DEFAULT_DRAFT.printColor,
      name: old.designFields?.name || "",
      year: old.designFields?.year || DEFAULT_DRAFT.year,
      names: old.designFields?.names || "",
      frontType: old.frontType,
      frontTexts: undefined,
      frontText: query.get("frontText") ?? DEFAULT_DRAFT.frontText,
      frontTechnique: old.frontTechnique,
      sleeveFlag: old.sleeveFlag,
      sleeveDetail: old.sleeveDetail,
      sleeveTechnique: old.sleeveTechnique,
      quantity,
    }) || { ...DEFAULT_DRAFT }
  );
}
export function storedDraft(
  raw: string | null,
  now = Date.now(),
): DesignDraft | null {
  try {
    const item = JSON.parse(raw || "null");
    return item &&
      Number.isFinite(item.savedAt) &&
      item.savedAt <= now &&
      now - item.savedAt < DRAFT_LIFETIME
      ? readDraft(item.design)
      : null;
  } catch {
    return null;
  }
}
export function saveDraft(draft: DesignDraft) {
  localStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({ savedAt: Date.now(), design: draft }),
  );
}
export function draftSummary(d: DesignDraft, product?: CatalogProduct) {
  return `${product?.name || "Prenda"} · ${d.color} · ${d.quantity ?? "cantidad por confirmar"}${d.quantity ? " unidades" : ""} · espalda: ${product?.designs?.find((x) => x.id === d.designStyle)?.name || d.designStyle} · pecho: ${d.frontType === "logo" ? "logo" : d.frontType === "name" ? "nombre" : "coordenadas"}${d.sleeveFlag !== "none" ? " · con personalización en manga" : ""}`;
}

export function draftInquiry(design: DesignDraft | null, product: CatalogProduct | null | undefined,
  quantity: string, group = "", date = "", interest = "Por decidir") {
  return {
    product: product?.name || interest,
    quantity,
    group,
    date,
    configuration: design && product ? {
      product: product.name,
      model: product.model,
      quantity: design.quantity ?? 0,
      color: product.colors.find((entry) => entry.name === design.color)?.name || "Por confirmar",
      design: product.designs?.find((entry) => entry.id === design.designStyle)?.name || "Por definir",
      printColor: PRINT_INKS.find((ink) => ink.hex === design.printColor.toLowerCase())?.name || design.printColor,
      front: ({ name: "Nombre", coordinates: "Coordenadas", logo: "Logo" })[design.frontType]
        + (design.frontTechnique === "embroidery" ? " en bordado" : " en DTF"),
      sleeve: design.sleeveFlag === "none" ? "Sin extra"
        : ({ spain: "Bandera de España", community: "Bandera autonómica", country: "Bandera de país", custom: "Logo propio" })[design.sleeveFlag]
          + (design.sleeveTechnique === "embroidery" ? " en bordado" : " en DTF"),
    } : undefined,
  };
}
