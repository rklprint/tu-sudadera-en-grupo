"use client";
import Link from "next/link";
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Check, CircleHelp, Columns2, Expand, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { DEFAULT_CATALOG, type CatalogProduct } from "@/lib/catalog";
import {
  DEFAULT_DRAFT,
  PRINT_INKS,
  DRAFT_KEY,
  activeDraft,
  draftSummary,
  draftInquiry,
  productForDraft,
  saveDraft,
  selectionForDraft,
  storedDraft,
  type DesignDraft,
} from "@/lib/design-draft";
import {
  editorDraft, persistEditor, productChange, restoreOriginalDesign, shareFingerprint, storeConsultation, updateSession, useOriginalDesign,
} from "@/lib/design-session";
import { pricingForSelection } from "@/lib/commercial";
import { inquiryWhatsappUrl } from "@/lib/contact";
import { isDefinitiveHoodieMockup } from "@/lib/hoodie-mockups";
import { getGarmentProfile, previewDesign } from "@/lib/garment-profile";
import { storefrontColorName, storefrontSwatch } from "@/lib/storefront-photo";
import { duplicateNames, EXAMPLE_NAMES, layoutNames, matchesName, parseNames, supportsLiveDesign } from "@/lib/name-layout";
import { resolveSleeveFlag, sleevePlacement } from "@/lib/sleeve-preview";
import { prepareLogo } from "@/lib/client-logo";
import { canPreviewDesign, extraPrice, DEFAULT_EXTRAS } from "@/lib/customization-catalog";
import { BRAND } from "@/lib/brand";
import { trackProductEvent } from "@/lib/analytics";
import { ProductPreview, DesignThumbnail } from "../_components/product-preview";
import { LiveArtwork } from "../_components/live-artwork";
import { BearMark } from "../_components/bear-mark";
import { SizeGuide } from "../_components/size-guide";
import s from "../_components/launch.module.css";
import editor from "./personalizer.module.css";

const ColorCompare = lazy(() => import("./color-compare"));
const QUESTIONS = [
  "¿Qué vais a llevar?",
  "¿Qué ponemos detrás?",
  "¿Y en el pecho?",
  "¿Cuántos sois?",
  "Así queda vuestra prenda",
];
const STEPS = [
  "Prenda y color",
  "Espalda",
  "Delantera y extras",
  "Cantidad",
  "Resumen",
];
const COMPACT_STEPS = ["Prenda", "Espalda", "Pecho", "Cantidad", "Resumen"];
const REFERENCE_NOTICE = "Mostramos el catálogo de referencia. Confirmaremos disponibilidad y precio al preparar la propuesta.";
const INKS = PRINT_INKS;
const euros = (cents: number) =>
  (cents / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" });

function luminance(hex: string) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return null;
  const linear = [1, 3, 5].map((offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function Personalizer({ initialDraft, initialSide, products }: {
  initialDraft: DesignDraft; initialSide: "front" | "back"; products?: readonly CatalogProduct[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const hasOriginal = useOriginalDesign();
  const [hydrated, setHydrated] = useState(false);
  const catalog = products ?? DEFAULT_CATALOG;
  const [saved, setSaved] = useState<DesignDraft | null>(null);
  const [step, setStep] = useState(0);
  const [returnStep, setReturnStep] = useState<number | null>(null);
  const [side, setSide] = useState(initialSide);
  const [zoomed, setZoomed] = useState(false);
  const [zoomMode, setZoomMode] = useState<"garment" | "detail" | "print" | "sleeve">("detail");
  const [search, setSearch] = useState("");
  const [comparing, setComparing] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [share, setShare] = useState<{
    url: string;
    token: string;
    revokeKey: string;
    expiresAt: number;
    fingerprint?: string;
  } | null>(null);
  const [verified, setVerified] = useState<{ draft: DesignDraft; token: string; same: boolean } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [sharingAvailable, setSharingAvailable] = useState(false);
  const [consent, setConsent] = useState(false);
  const catalogNotice = !products ? REFERENCE_NOTICE : products.length ? "" : "Ahora mismo no hay prendas disponibles.";
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomOpener = useRef<HTMLButtonElement>(null);
  const compareOpener = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const logoRequest = useRef(0);
  useEffect(() => {
    if (hydrated) persistEditor(draft);
  }, [draft, hydrated]);
  useEffect(() => {
    if (!share || step !== 4) return;
    let active = true;
    shareFingerprint(draft).then((fingerprint) => {
      if (active) setVerified({ draft, token: share.token, same: Boolean(fingerprint) && fingerprint === share.fingerprint });
    }).catch(() => {
      if (active) setVerified({ draft, token: share.token, same: false });
    });
    return () => { active = false; };
  }, [draft, share, step]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const el = workspace.current;
    if (!viewport || !el) return;
    let frame = 0;
    const positionBars = () => {
      const keyboard = Math.abs(viewport.scale - 1) < .01 && viewport.height < window.innerHeight * .8;
      el.toggleAttribute("data-keyboard", keyboard);
      el.style.setProperty("--visible-height", `${viewport.height}px`);
      el.style.setProperty("--visual-top", `${keyboard ? viewport.offsetTop : 0}px`);
      const inset = keyboard ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      el.parentElement?.style.setProperty("--keyboard-bottom", `${inset}px`);
    };
    const revealField = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        if (!el.hasAttribute("data-keyboard") || !field?.matches("input,textarea,select") || !el.contains(field)) return;
        const bounds = field.getBoundingClientRect();
        const top = viewport.offsetTop + (el.querySelector("aside")?.clientHeight || 0) + 10;
        const bottom = viewport.offsetTop + viewport.height - (el.nextElementSibling?.clientHeight || 0) - 12;
        const delta = bounds.top < top || bounds.height > bottom - top
          ? bounds.top - top : Math.max(0, bounds.bottom - bottom);
        if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" });
      });
    };
    const resize = () => { positionBars(); revealField(); };
    const stage = el.querySelector("aside");
    const transition = (event: TransitionEvent) => { if (event.propertyName === "height") revealField(); };
    positionBars();
    el.addEventListener("focusin", revealField);
    stage?.addEventListener("transitionend", transition);
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", positionBars);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("focusin", revealField);
      stage?.removeEventListener("transitionend", transition);
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", positionBars);
    };
  }, []);
  useEffect(() => {
    if (step !== STEPS.length - 1) return;
    const controller = new AbortController();
    fetch("/api/disenos-compartidos", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => response.ok && (await response.json()).available === true)
      .then((available) => { if (!controller.signal.aborted) setSharingAvailable(available); })
      .catch(() => { if (!controller.signal.aborted) setSharingAvailable(false); });
    return () => controller.abort();
  }, [step]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const query = new URLSearchParams(location.search);
      setDraft(editorDraft(query));
      setHydrated(true);
      if (query.get("side") === "front") setSide("front");
      if (query.get("step") === "espalda" && query.has("designStyle")) setStep(1);
      try {
        const savedDraft = storedDraft(localStorage.getItem(DRAFT_KEY));
        setSaved(savedDraft);
        if (!savedDraft) localStorage.removeItem(DRAFT_KEY);
        const old = JSON.parse(
          localStorage.getItem("tsg.share.owner") || "null",
        );
        if (
          old?.url &&
          old?.token &&
          old?.revokeKey &&
          old.expiresAt > Date.now()
        )
          setShare(old);
        else localStorage.removeItem("tsg.share.owner");
      } catch {
        /* Storage can be unavailable. */
      }
    });
    void trackProductEvent("personalizador_started");
    return () => {
      active = false;
    };
  }, []);
  const product = productForDraft(draft, catalog);
  const color = product?.colors.find((c) => c.name === draft.color);
  const colorLabel = color ? storefrontColorName(color) : draft.color;
  const fabricLight = color && luminance(storefrontSwatch(color));
  const inkLight = luminance(draft.printColor);
  const lowContrast = fabricLight != null && inkLight != null &&
    (Math.max(fabricLight, inkLight) + 0.05) / (Math.min(fabricLight, inkLight) + 0.05) < 2.5;
  const inkName = INKS.find((ink) => ink.hex === draft.printColor.toLowerCase())?.name || draft.printColor;
  const designs =
    product?.designs?.filter(
      (d) => d.active && d.products.includes(product.slug),
    ) || [];
  const design = designs.find((d) => d.id === draft.designStyle);
  const suppliedFront = product?.slug === "sudadera-gildan-18500" && isDefinitiveHoodieMockup(color?.frontImage, "front");
  const profile = product && color ? getGarmentProfile(product, color, side) : undefined;
  const artworkOnSide = design?.view === side && canPreviewDesign(design) ? previewDesign(design, profile) : undefined;
  const focusX = artworkOnSide ? artworkOnSide.position.x + artworkOnSide.size.width / 2 : profile?.chest.x ?? 50;
  const focusY = artworkOnSide ? artworkOnSide.position.y + artworkOnSide.size.height / 2
    : side === "back" ? 60 : profile?.chest.y ?? (suppliedFront ? 47 : 43);
  // Leave a margin round the full artwork, including the name and promotion.
  const detailScale = artworkOnSide
    ? Math.max(1, Math.min(6, 86 / Math.max(artworkOnSide.size.width, artworkOnSide.size.height)))
    : side === "back" ? 2.4 : profile?.chest.scale ?? (suppliedFront ? 5.7 : 2.85);
  const live = Boolean(
    design &&
      supportsLiveDesign(design.id, design.file) &&
      draft.rendering === "live",
  );
  const namesLayout = layoutNames(draft.designStyle, draft.names);
  const example = live && !namesLayout.names.length;
  const duplicates = duplicateNames(draft.names);
  const query = search.trim();
  const searchResults = query
    ? (example ? parseNames(EXAMPLE_NAMES) : namesLayout.names).filter((name) => matchesName(name, query))
    : [];
  const matchCount = searchResults.length;
  const sleeve = {
    type: draft.sleeveFlag, detail: draft.sleeveDetail, technique: draft.sleeveTechnique,
  };
  const flag = resolveSleeveFlag(sleeve);
  const sleeveArea = flag && product && color
    ? sleevePlacement(product.slug, side === "front" ? color.frontImage : color.backImage, side)
    : undefined;
  const selection = product ? selectionForDraft(draft, product) : null;
  const pricing =
    product && selection && draft.quantity
      ? pricingForSelection(product, draft.quantity, selection)
      : null;
  const unit = pricing?.quotedUnitPriceCents ?? null;
  const quantityLabel = draft.quantity === null
    ? "Cantidad por confirmar"
    : `${draft.quantity} ${draft.quantity === 1 ? "prenda" : "prendas"}`;
  function extraLabel(id: string) {
    const cents = extraPrice(
      id,
      (product?.extras ?? DEFAULT_EXTRAS).filter((e) =>
        e.products.includes(draft.productSlug),
      ),
    );
    return cents === null ? "a consultar" : `+${euros(cents)}/prenda`;
  }
  function update(patch: Partial<DesignDraft>) {
    if (patch.quantity !== undefined) updateSession({ quantity: patch.quantity });
    if (patch.printColor !== undefined) updateSession({ printColor: patch.printColor });
    setDraft((current) => ({ ...current, ...patch }));
    setConsent(false);
    if (step === 1) setSide("back");
    if (step === 2) setSide("front");
    setMessage("");
    setError("");
  }
  function chooseProduct(p: CatalogProduct) {
    const change = productChange(draft, p);
    if (!change) {
      setError("Esta prenda no admite todas tus opciones. Revisa el color, el diseño y los acabados antes de cambiarla. Tu propuesta se conserva.");
      return;
    }
    update(change);
    void trackProductEvent("producto_selected", { product_slug: p.slug });
  }
  function go(index: number, returnTo: number | null = null) {
    setReturnStep(returnTo);
    setStep(index);
    if (index === 1) setSide("back");
    if (index === 2) setSide("front");
    requestAnimationFrame(() => {
      const title = heading.current;
      if (!title) return;
      title.focus({ preventScroll: true });
      const bounds = title.getBoundingClientRect();
      if (window.innerWidth <= 900 || bounds.top < 72 || bounds.bottom > window.innerHeight)
        title.scrollIntoView({
          block: "start",
          behavior: "instant",
        });
    });
    void trackProductEvent("personalizador_step", { step: index + 1 });
  }
  function zoom(event: MouseEvent<HTMLButtonElement>, mode: typeof zoomMode = "detail") {
    zoomOpener.current = event.currentTarget;
    setZoomMode(mode);
    setSearch("");
    setZoomed(true);
    dialog.current?.showModal();
  }
  function save() {
    try {
      saveDraft(draft);
      setSaved(draft);
      setMessage(
        "Guardado en este navegador durante 30 días. Todavía no se ha enviado.",
      );
    } catch {
      setError(
        "No se ha podido guardar en este navegador. Puedes continuar con la consulta.",
      );
    }
  }
  function removeSaved() {
    try {
      localStorage.removeItem(DRAFT_KEY);
      setSaved(null);
      setMessage("Borrador local eliminado.");
    } catch {
      setError("No se ha podido borrar el guardado.");
    }
  }
  function consult() {
    if (storeConsultation(draft)) {
      void trackProductEvent("personalizador_completed", {
        product_slug: draft.productSlug,
        quantity: draft.quantity,
      });
      router.push("/presupuesto");
    } else {
      setError(
        "Este navegador no permite guardar la configuración. Prueba a habilitar el almacenamiento.",
      );
    }
  }
  async function createShare() {
    if (!consent || sharing) return;
    setSharing(true);
    setError("");
    try {
      const fingerprint = await shareFingerprint(draft);
      const response = await fetch("/api/disenos-compartidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ design: activeDraft(draft) }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "No se ha podido crear el enlace.");
      const item = {
        fingerprint,
        url: new URL(`/d/${data.token}`, location.origin).href,
        token: data.token,
        revokeKey: data.revokeKey,
        expiresAt: data.expiresAt,
      };
      setShare(item);
      try {
        localStorage.setItem("tsg.share.owner", JSON.stringify(item));
      } catch {
        setMessage(
          "El enlace está creado. Puedes desactivarlo mientras mantengas esta página abierta; no se pudo guardar el acceso en este navegador.",
        );
      }
      void trackProductEvent("design_shared");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido compartir.");
    } finally {
      setSharing(false);
    }
  }
  async function revoke() {
    if (!share) return;
    try {
      const r = await fetch(`/api/disenos-compartidos/${share.token}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revokeKey: share.revokeKey }),
      });
      if (!r.ok) throw new Error();
      setShare(null);
      setConsent(false);
      localStorage.removeItem("tsg.share.owner");
      setMessage("Enlace desactivado.");
    } catch {
      setError("No se pudo desactivar el enlace. Vuelve a intentarlo.");
    }
  }
  function changeSide(next: typeof side) {
    if (zoomMode === "print" && next === "front") setZoomMode("detail");
    setSide(next);
  }
  const sideControls = (
    <div className={s.toggle} role="group" aria-label="Vista de la prenda">
      <button aria-pressed={side === "front"} onClick={() => changeSide("front")}>Delante</button>
      <button aria-pressed={side === "back"} onClick={() => changeSide("back")}>Espalda</button>
    </div>
  );
  const contrastNotice = lowContrast && fabricLight != null && (live || design?.preview?.recolorable) && (
    <div className={s.notice}>
      <p role="status">{inkName} tiene poco contraste sobre {colorLabel.toLocaleLowerCase("es")}.</p>
      <button type="button" className={editor.help}
        onClick={() => update({ printColor: fabricLight > .2 ? "#17191d" : "#ffffff" })}>
        Probar tinta {fabricLight > .2 ? "negra" : "blanca"}
      </button>
    </div>
  );
  const renderPreview = (fullResolution = false, previewSide = side, previewColor = color, context?: "primary" | "summary") =>
    product && previewColor ? (
      <ProductPreview
        animateSideChange
        priority={context === "primary"}
        size={context === "summary" ? 320 : undefined}
        fullResolution={fullResolution}
        product={product}
        color={previewColor}
        side={previewSide}
        design={design}
        summary={draftSummary({ ...draft, color: previewColor.name }, product)}
        overlay={{
          frontType: draft.frontType,
          frontText: draft.frontText,
          frontLogo: draft.frontLogo,
          printColor: draft.printColor,
          backName: draft.name,
          backLines: [],
          ...(live ? { live: { year: draft.year, names: draft.names, highlight: fullResolution ? query : undefined } } : {}),
        }}
        sleeve={sleeve}
        onLoad={() => {}}
        onAssetError={() =>
          setError(
            "No se ha podido cargar una imagen. La elección se conserva; vuelve a intentarlo.",
          )
        }
      />
    ) : (
      <div className={s.empty}>
        Elige una prenda y un color disponibles para ver la maqueta.
      </div>
    );
  return (
    <>
      <header className={editor.toolbar}>
        <Link prefetch={false} href="/" aria-label="TSG Studio · Volver al inicio de Tu Sudadera en Grupo" className={editor.wordmark}>
          <ArrowLeft size={18} /><BearMark /><span>TSG <em>Studio</em></span>
        </Link>
        <h1>Diseña tu <em>prenda.</em></h1>
        <div className={editor.toolbarActions}>
          <button type="button" className={editor.tool} onClick={save} aria-label="Guardar diseño">
            {saved === draft ? <Check size={18} /> : <Bookmark size={18} />} <span>{saved === draft ? "Guardado" : "Guardar"}</span>
          </button>
          <button type="button" className={editor.tool} aria-label="Ayuda" aria-expanded={helpOpen} aria-controls="studio-help" onClick={() => setHelpOpen(!helpOpen)}>
            <CircleHelp size={18} /><span>Ayuda</span>
          </button>
        </div>
      </header>
      <div id="studio-help" hidden={!helpOpen} className={s.notice}>
        <p>Prueba colores y personaliza las dos caras. Puedes volver a cualquier paso sin perder los cambios. Al guardar, la idea se conserva en este navegador durante 30 días.</p>
        <button className={editor.help} onClick={consult}>Necesito ayuda con mi diseño ↗</button>
      </div>
      <ol className={`${s.steps} ${editor.stepList}`} aria-label="Pasos del personalizador">
        {STEPS.map((label, i) => (
          <li key={label} data-state={step === i ? "active" : i < step ? "past" : "next"}>
            <button
              className={s.step}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i, step === 4 && i < 4 ? 4 : null)}
            >
              <b>0{i + 1}</b>
              <span className={editor.fullStep}>{label}</span>
              <span className={editor.compactStep}>{COMPACT_STEPS[i]}</span>
            </button>
          </li>
        ))}
      </ol>
      <div ref={workspace} className={`${s.config} ${editor.workspace}`}>
        <aside className={`${s.preview} ${editor.garmentPreview}`} aria-label="Vista de la prenda"
          style={{ "--fabric": color ? storefrontSwatch(color) : "#9ed8f4" } as CSSProperties}>
          <div className={`${s.previewTop} ${editor.previewTools}`}>
            {sideControls}
            <button className={editor.tool} onClick={(event) => zoom(event)} aria-label="Ampliar prenda" aria-haspopup="dialog">
              <Expand size={18} /><span>Ampliar</span>
            </button>
          </div>
          <div className={`${s.previewImage} ${editor.normalCanvas}`}>
            {renderPreview(false, side, color, "primary")}
            <button className={editor.tapTarget} tabIndex={-1} aria-label="Ver detalle de la prenda" aria-haspopup="dialog" onClick={(event) => zoom(event)} />
          </div>
          <div className={editor.previewFoot}>
            <p className={s.previewCaption}>
              <span>{product?.model || "Prenda"} · {colorLabel}</span>
              <small>{example && side === "back" ? "Nombres de ejemplo" : "Vista orientativa"}</small>
            </p>
            {color && product && product.colors.length > 1 && (
              <button ref={compareOpener} className={editor.tool} aria-haspopup="dialog" aria-label="Comparar colores" onClick={() => {
                setComparing(true);
                void trackProductEvent("color_compare", { product_slug: draft.productSlug });
              }}>
                <Columns2 size={17} /> Comparar<span> colores</span>
              </button>
            )}
          </div>
        </aside>
        <section key={step} className={`${s.panel} ${editor.controls}`} aria-label={STEPS[step]}>
          <div className={editor.stepTitle}>
            <span className={s.eyebrow}>Paso {step + 1} de 5</span>
            <h2 ref={heading} tabIndex={-1}>{QUESTIONS[step]}</h2>
          </div>
          {step > 0 && (
            <div className={editor.previousChoices} role="group" aria-label="Editar elecciones anteriores">
              {[colorLabel, design?.name || "Por definir", draft.frontType === "logo" ? "Logo" : draft.frontText || "Por definir", quantityLabel]
                .slice(0, step).map((value, index) => (
                  <button key={index} type="button" onClick={() => go(index, returnStep ?? step)}
                    aria-label={`Cambiar ${STEPS[index]}: ${value}`}>{value} <span aria-hidden="true">✎</span></button>
                ))}
            </div>
          )}
          {hasOriginal && (
            <div className={s.saved}>
              <span>Estás probando una copia.</span>
              <button type="button" className={s.quiet} onClick={() => {
                const original = restoreOriginalDesign();
                if (!original) return;
                logoRequest.current++;
                setConsent(false);
                setError("");
                setDraft(original);
                setMessage("Diseño original recuperado.");
              }}>Recuperar mi diseño</button>
            </div>
          )}
          {saved && saved !== draft && (
            <div className={s.saved}>
              <span>Tienes una idea guardada en este navegador.</span>
              <button className={s.quiet} onClick={() => {
                logoRequest.current++;
                setDraft(saved);
                setMessage("Borrador recuperado.");
              }}>
                Recuperar
              </button>
              <button className={s.quiet} onClick={removeSaved}>Eliminar guardado</button>
            </div>
          )}
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className={s.notice} role="status">
              {message}
            </p>
          )}
          {step === 0 && (
            <>
              <div className={editor.garments} role="group" aria-label="Tipo de prenda">
                {catalog
                  .filter((p) => p.active)
                  .map((p) => (
                    <button
                      className={s.option}
                      key={p.slug}
                      aria-pressed={p.slug === draft.productSlug}
                      onClick={() => chooseProduct(p)}
                    >
                      <strong>{p.name}</strong>
                      <small>{p.model}</small>
                    </button>
                  ))}
              </div>
              <h3 className={editor.colorTitle}>Color · {colorLabel}</h3>
              <div className={editor.swatches} role="group" aria-label="Color de la prenda">
                {product?.colors.map((c) => (
                  <button
                    className={editor.swatch}
                    key={c.name}
                    aria-label={storefrontColorName(c)}
                    title={storefrontColorName(c)}
                    aria-pressed={draft.color === c.name}
                    onClick={() => {
                      update({ color: c.name });
                      void trackProductEvent("color_selected", {
                        color: c.name,
                      });
                    }}
                  >
                    <span aria-hidden="true" style={{ background: storefrontSwatch(c) }} />
                    {storefrontColorName(c)}
                  </button>
                ))}
              </div>
              {product && !color && (
                <p className={s.notice}>
                  El color anterior no está disponible en esta prenda. Elige
                  otro para continuar.
                </p>
              )}
              {contrastNotice}
              {catalogNotice && <p className={s.muted}>{catalogNotice}</p>}
              {product && (
                <SizeGuide model={product.model} sizes={product.sizes} />
              )}
              <p className={s.muted}>
                Puedes mezclar tallas en el pedido. Las confirmaremos contigo
                antes de producir.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <div className={`${s.designOptions} ${editor.designChoices}`} role="group" aria-label="Diseño de espalda">
                {designs.map((d) => (
                  <button
                    className={s.designOption}
                    key={d.id}
                    aria-pressed={draft.designStyle === d.id}
                    onClick={() =>
                      update({ designStyle: d.id, rendering: "live" })
                    }
                  >
                    <span aria-hidden="true" className={editor.thumbnail}>
                      <DesignThumbnail design={d} printColor={draft.printColor} live={draft} />
                    </span>
                    {d.name}
                  </button>
                ))}
              </div>
              {!design && (
                <p className={s.notice}>
                  Selecciona un diseño disponible para esta prenda.
                </p>
              )}
              {design && supportsLiveDesign(design.id, design.file) ? (
                <>
                  <label className={s.field}>
                    Nombre sobre el diseño
                    <input
                      value={draft.name}
                      maxLength={18}
                      placeholder="Ej. LAURA"
                      onChange={(e) =>
                        update({ name: e.target.value, rendering: "live" })
                      }
                    />
                  </label>
                  <label className={s.field}>
                    Año o promoción
                    <input
                      value={draft.year}
                      maxLength={12}
                      onChange={(e) =>
                        update({ year: e.target.value, rendering: "live" })
                      }
                    />
                  </label>
                  <label className={s.field}>
                    Nombres dentro de la{" "}
                    {draft.designStyle === "x" ? "X" : "cifra"}
                    <textarea
                      value={draft.names}
                      maxLength={6000}
                      rows={5}
                      placeholder={"Ana\nCarlos\nLaura"}
                      onChange={(e) =>
                        update({ names: e.target.value, rendering: "live" })
                      }
                    />
                    <small>
                      Un nombre por línea. Puedes completar el listado más adelante.
                    </small>
                  </label>
                  <div className={editor.nameCheck}>
                    <div role="status">
                      {example ? <p>Nombres de ejemplo. Al añadir tu lista, se sustituirán todos.</p>
                        : <p>{namesLayout.names.length} {namesLayout.names.length === 1 ? "nombre en el listado" : "nombres en el listado"}
                          {draft.quantity !== null && draft.quantity !== namesLayout.names.length && ` · Has indicado ${quantityLabel}.`}</p>}
                      {duplicates.length > 0 && (
                        <p>Posibles duplicados · {duplicates.join(", ")}. Conservamos todas las entradas.</p>
                      )}
                    </div>
                    {live && <button className={editor.tool} aria-haspopup="dialog" type="button" onClick={(event) => {
                      setSide("back");
                      zoom(event, "print");
                    }}><Search size={16} /> Encuentra tu nombre</button>}
                  </div>
                  {namesLayout.needsProof && (
                    <p className={s.notice}>
                      El listado necesita ajuste en la maqueta para leerse bien.
                      Conservamos los {namesLayout.names.length} nombres
                      completos
                      {!namesLayout.lines.length
                        ? "; la vista muestra solo la silueta"
                        : ""}
                      .
                    </p>
                  )}
                  {draft.rendering === "reference" && (
                    <p className={s.muted}>
                      Has abierto una referencia anterior. Al editar se creará
                      una nueva composición.
                    </p>
                  )}
                </>
              ) : (
                <p className={s.notice}>
                  La ilustración se muestra como referencia. Cuéntanos las
                  adaptaciones en la consulta y las prepararemos en la maqueta.
                </p>
              )}
              <h3>Color del estampado · {inkName}</h3>
              <div className={s.colors} role="group" aria-label="Color del estampado">
                {INKS.map((ink) => (
                  <button
                    className={s.color}
                    key={ink.hex}
                    title={ink.name}
                    aria-label={`Estampado ${ink.name}`}
                    aria-pressed={draft.printColor === ink.hex}
                    onClick={() => update({ printColor: ink.hex })}
                  >
                    <span style={{ background: ink.hex }} />
                  </button>
                ))}
              </div>
              {contrastNotice}
              <button className={editor.help} onClick={consult}>
                Tengo un diseño propio o necesito ayuda ↗
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <div className={s.options}>
                {(["coordinates", "name", "logo"] as const).map((type, i) => (
                  <button
                    className={s.option}
                    key={type}
                    aria-pressed={draft.frontType === type}
                    onClick={() => {
                      if (type !== "logo") logoRequest.current++;
                      update({
                        frontType: type,
                        ...(type !== "logo" ? { frontLogo: "" } : {}),
                        frontTexts: {
                          coordinates:
                            draft.frontType === "coordinates"
                              ? draft.frontText
                              : draft.frontTexts?.coordinates ||
                                DEFAULT_DRAFT.frontText,
                          name:
                            draft.frontType === "name"
                              ? draft.frontText
                              : draft.frontTexts?.name || "",
                        },
                        frontText:
                          type === draft.frontType
                            ? draft.frontText
                            : type === "coordinates"
                              ? draft.frontTexts?.coordinates ||
                                DEFAULT_DRAFT.frontText
                              : type === "name"
                                ? draft.frontTexts?.name || ""
                                : "",
                      });
                    }}
                  >
                    {["Coordenadas", "Nombre / texto", "Mi logo"][i]}
                  </button>
                ))}
              </div>
              {draft.frontType === "logo" ? (
                <div className={s.field}>
                  <label htmlFor="chest-logo">Logo del pecho</label>
                  <input
                    id="chest-logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const request = ++logoRequest.current;
                      e.target.value = "";
                      try {
                        const frontLogo = await prepareLogo(file);
                        if (logoRequest.current === request) update({ frontLogo });
                      } catch (err) {
                        if (logoRequest.current !== request) return;
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Imagen no válida.",
                        );
                      }
                    }}
                  />
                  <small>
                    PNG, JPG o WebP · hasta 5 MB. Mejor con fondo transparente.
                    Se prepara en tu navegador; aún no se ha enviado.
                  </small>
                  {draft.frontLogo && (
                    <button
                      className={s.quiet}
                      type="button"
                      onClick={() => {
                        logoRequest.current++;
                        update({ frontLogo: "" });
                      }}
                    >
                      Quitar logo
                    </button>
                  )}
                </div>
              ) : (
                <label className={s.field}>
                  {draft.frontType === "coordinates"
                    ? "Coordenadas"
                    : "Texto del pecho"}
                  <input
                    value={draft.frontText}
                    maxLength={60}
                    onChange={(e) => update({ frontText: e.target.value })}
                  />
                </label>
              )}
              <p className={s.muted}>
                Diseño frontal pequeño y centrado, con espacio alrededor. El
                tamaño final se confirma en la maqueta.
              </p>
              <label className={s.field}>
                Acabado del pecho
                <select
                  value={draft.frontTechnique}
                  onChange={(e) =>
                    update({
                      frontTechnique: e.target
                        .value as DesignDraft["frontTechnique"],
                    })
                  }
                >
                  <option value="print">DTF · incluido</option>
                  <option value="embroidery">
                    Bordado ·{" "}
                    {extraLabel(
                      draft.frontType === "coordinates"
                        ? "pecho-coordenadas-bordadas"
                        : "pecho-logo-bordado",
                    )}
                  </option>
                </select>
              </label>
              <details>
                <summary>Personalizar la manga</summary>
                <div className={s.fields} style={{ marginTop: 16 }}>
                  <label className={s.field}>
                    Detalle
                    <select
                      value={draft.sleeveFlag}
                      onChange={(e) =>
                        update({
                          sleeveFlag: e.target
                            .value as DesignDraft["sleeveFlag"],
                        })
                      }
                    >
                      <option value="none">Sin extra en manga</option>
                      <option value="spain">Bandera de España</option>
                      <option value="community">Bandera autonómica</option>
                      <option value="country">Bandera de otro país</option>
                      <option value="custom">Otro logo</option>
                    </select>
                  </label>
                  {draft.sleeveFlag !== "none" && (
                    <>
                      <label className={s.field}>
                        Técnica
                        <select
                          value={draft.sleeveTechnique}
                          onChange={(e) =>
                            update({
                              sleeveTechnique: e.target
                                .value as DesignDraft["sleeveTechnique"],
                            })
                          }
                        >
                          <option value="print">
                            DTF · {extraLabel("manga-dtf")}
                          </option>
                          <option value="embroidery">
                            Bordado ·{" "}
                            {extraLabel(
                              draft.sleeveFlag === "custom"
                                ? "manga-logo-bordado"
                                : "manga-bandera-bordada",
                            )}
                          </option>
                        </select>
                      </label>
                      {draft.sleeveFlag !== "spain" && (
                        <label className={s.field}>
                          Describe el logo o la bandera
                          <input
                            value={draft.sleeveDetail}
                            maxLength={120}
                            onChange={(e) =>
                              update({ sleeveDetail: e.target.value })
                            }
                          />
                          {!flag && <small>Montaje pendiente. Revisaremos el archivo contigo antes de producir.</small>}
                        </label>
                      )}
                      {sleeveArea && (
                        <button className={editor.tool} type="button" aria-haspopup="dialog" onClick={(event) => zoom(event, "sleeve")}>
                          <Expand size={18} /> Ver detalle de manga
                        </button>
                      )}
                      {flag && !sleeveArea && <small>Confirmaremos la posición en la maqueta.</small>}
                    </>
                  )}
                </div>
              </details>
            </>
          )}
          {step === 3 && (
            <>
              <label className={s.field}>
                Cantidad aproximada
                <input
                  type="number"
                  min={1}
                  max={10000}
                  inputMode="numeric"
                  value={draft.quantity ?? ""}
                  placeholder="Por confirmar"
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    update({
                      quantity:
                        e.target.value &&
                        Number.isInteger(n) &&
                        n >= 1 &&
                        n <= 10000
                          ? n
                          : null,
                    });
                  }}
                />
              </label>
              <label className={s.check}>
                <input
                  type="checkbox"
                  checked={draft.quantity === null}
                  onChange={(e) =>
                    update({ quantity: e.target.checked ? null : 25 })
                  }
                />
                Todavía no sabemos cuántos somos
              </label>
              <div className={s.priceBox}>
                {unit !== null && draft.quantity ? (
                  <>
                    <strong>
                      {euros(unit)} <small>/ prenda</small>
                    </strong>
                    <p>
                      {euros(unit * draft.quantity)} en total · IVA incluido
                    </p>
                  </>
                ) : (
                  <>
                    <strong>Lo concretamos contigo</strong>
                    <p>
                      {draft.quantity === null
                        ? "Puedes consultar sin cantidad definida."
                        : "Para esta cantidad o acabado prepararemos un presupuesto a medida."}
                    </p>
                  </>
                )}
              </div>
              <p className={s.muted}>{BRAND.inclusions}</p>
              {pricing && pricing.commonExtrasCents > 0 && (
                <p>
                  Extras seleccionados: {euros(pricing.commonExtrasCents)} por
                  prenda
                  {pricing.customPricingRequired
                    ? " más los acabados a consultar"
                    : ""}
                  .
                </p>
              )}
              <details>
                <summary>Ver tarifas por cantidad</summary>
                <table className={s.table}>
                  <caption>
                    {product?.model} · precio base por prenda, IVA incluido
                  </caption>
                  <thead>
                    <tr>
                      <th>Unidades</th>
                      <th>Precio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product?.priceTiers.map((t) => (
                      <tr key={t.min}>
                        <td>{t.label}</td>
                        <td>
                          {t.unitPriceCents === null
                            ? "Consultar"
                            : euros(t.unitPriceCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
          {step === 4 && (
            <>
              {product && color && <div className={editor.reviewPhotos} role="group" aria-label="Ambas caras de tu diseño">
                {(["front", "back"] as const).map(view => (
                  <figure key={view}>
                    <div className={s.previewImage}>{renderPreview(false, view, color, "summary")}</div>
                    <figcaption>{view === "front" ? "Delante" : "Espalda"}</figcaption>
                  </figure>
                ))}
              </div>}
              {contrastNotice}
              <dl className={s.summary}>
                {[
                  ["Prenda", product?.name || draft.productSlug],
                  ["Color", colorLabel],
                  ["Espalda", design?.name || "Por definir"],
                  ["Estampado", inkName],
                  ...(live ? [
                    ["Nombre y promoción", [draft.name, draft.year].filter(Boolean).join(" · ") || "Por definir"],
                    ...(namesLayout.names.length ? [["Listado", `${namesLayout.names.length} nombres`]] : []),
                  ] : []),
                  [
                    "Pecho",
                    draft.frontType === "logo"
                      ? draft.frontLogo
                        ? "Logo seleccionado"
                        : "Logo pendiente"
                      : draft.frontText || "Por definir",
                  ],
                  [
                    "Manga",
                    draft.sleeveFlag === "none"
                      ? "Sin extra"
                      : draft.sleeveFlag === "spain"
                        ? "España"
                        : draft.sleeveDetail || "Por definir",
                  ],
                  [
                    "Cantidad",
                    draft.quantity
                      ? `${draft.quantity} prendas`
                      : "Por confirmar",
                  ],
                  [
                    "Precio",
                    unit === null
                      ? "A consultar"
                      : `${euros(unit)} / prenda · IVA incluido`,
                  ],
                  ...(unit !== null && draft.quantity !== null
                    ? [["Total del grupo", `${euros(unit * draft.quantity)} · IVA incluido`]]
                    : []),
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className={s.muted}>
                {BRAND.approval} La consulta no inicia un pago.
              </p>
              <div className={s.actions}>
                {product && color && design && <a className={s.secondary} target="_blank" rel="noopener noreferrer"
                  href={inquiryWhatsappUrl(draftInquiry(draft, product, String(draft.quantity ?? "")))} data-contact-source="personalizer">
                  Preparar WhatsApp ↗
                </a>}
                <button className={s.secondary} onClick={save}>
                  Guardar en este navegador
                </button>
              </div>
              {(sharingAvailable || share) && <details>
                <summary>Compartir con el grupo</summary>
                <div className={s.shareActions} style={{ marginTop: 16 }}>
                  <p className={s.muted}>
                    Se crea una copia de solo lectura durante 7 días. Cualquiera
                    con el enlace podrá ver los nombres y el logo incluidos. Tus
                    datos de contacto no se comparten.
                  </p>
                  {share && (verified?.draft !== draft || verified.token !== share.token || !verified.same) ? (
                    <>
                      <p role="status">{verified?.draft !== draft || verified.token !== share.token
                        ? "Comprobando la versión compartida…"
                        : "El enlace guardado corresponde a otra versión o no se ha podido comprobar. Desactívalo para compartir esta propuesta."}</p>
                      <button className={s.quiet} onClick={revoke}>Desactivar enlace</button>
                    </>
                  ) : share ? (
                    <>
                      <label className={s.field}>
                        Enlace de la copia compartida
                        <input
                          readOnly
                          value={share.url}
                          onFocus={(e) => e.target.select()}
                        />
                      </label>
                      <p className={s.muted}>
                        Los cambios posteriores no modifican esta copia.
                      </p>
                      <div className={s.actions}>
                        <button
                          className={s.secondary}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(share.url);
                              setMessage("Enlace copiado.");
                            } catch {
                              setError("Selecciona el enlace y cópialo.");
                            }
                          }}
                        >
                          Copiar enlace
                        </button>
                        <button className={s.quiet} onClick={revoke}>
                          Desactivar enlace
                        </button>
                      </div>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`Nuestra idea de TSG: ${share.url}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          void trackProductEvent("design_share_whatsapp_clicked", {
                            source: "shared_design",
                          })
                        }
                      >
                        Compartir por WhatsApp ↗
                      </a>
                      <small>Abrir WhatsApp no envía el mensaje.</small>
                    </>
                  ) : (
                    <>
                      <label className={s.check}>
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                        />
                        Quiero crear un enlace visible para quienes lo reciban.
                      </label>
                      <button
                        className={s.secondary}
                        disabled={
                          !consent || sharing || !product || !color || !design
                        }
                        onClick={createShare}
                      >
                        {sharing
                          ? "Creando enlace…"
                          : "Crear enlace durante 7 días"}
                      </button>
                    </>
                  )}
                </div>
              </details>}
            </>
          )}
          {step === 4 && (
            <button type="button" className={editor.help} onClick={() => go(0)}>Seguir editando</button>
          )}
        </section>
      </div>
      <section className={editor.priceBar} aria-label="Precio del grupo">
        <button type="button" className={editor.round} disabled={!step} aria-label="Anterior"
          onClick={() => go(returnStep ?? step - 1)}><ArrowLeft size={18} /></button>
        <button type="button" className={editor.groupPrice} aria-describedby="editar-cantidad"
          onClick={() => go(3, step === 4 ? 4 : null)}>
          <strong aria-live="polite" aria-atomic="true">
            {unit === null ? "A consultar" : `${euros(unit)}/ud.`}
          </strong>
          <span>{quantityLabel}{unit !== null && draft.quantity !== null &&
            <span className={editor.total}> · {euros(unit * draft.quantity)} en total · IVA incluido</span>}
          </span>
        </button>
        <span id="editar-cantidad" className="sr-only">Ver y editar la cantidad del grupo</span>
        <button className={`${editor.round} ${editor.mobileZoom}`} aria-label="Ver prenda" aria-haspopup="dialog" onClick={(event) => zoom(event)}>
          <Expand size={18} />
        </button>
        {step < 4 ? (
          <button className={editor.primary} onClick={() => go(returnStep ?? step + 1)}
            disabled={(step === 0 && (!product || !color)) || (step === 1 && !design)}>
            {returnStep === null ? "Continuar" : "Volver a " + STEPS[returnStep]} <ArrowRight size={18} />
          </button>
        ) : (
          <button className={editor.primary} disabled={!product || !color || !design} onClick={consult}>
            Pedir presupuesto <ArrowRight size={18} />
          </button>
        )}
      </section>
      {comparing && product && color && product.colors.length > 1 && (
        <Suspense fallback={<span role="status">Abriendo comparador…</span>}>
          <ColorCompare product={product} current={color} initialSide={side} preview={renderPreview} example={example}
            choose={(chosen) => {
              update({ color: chosen.name });
              void trackProductEvent("color_selected", { color: chosen.name });
            }}
            dismiss={() => {
              setComparing(false);
              compareOpener.current?.focus({ preventScroll: true });
            }}
          />
        </Suspense>
      )}
      <dialog
        className={`${s.dialog} ${editor.zoomDialog}`}
        ref={dialog}
        onClose={() => {
          setZoomed(false);
          zoomOpener.current?.focus({ preventScroll: true });
        }}
        aria-label="Vista ampliada de la prenda"
      >
        <div className={editor.zoomTools}>
          <div className={editor.zoomBar}>
            {sideControls}
            <button className={editor.round} autoFocus aria-label="Cerrar" onClick={() => dialog.current?.close()}><X size={20} /></button>
          </div>
          <div className={editor.zoomModes} role="group" aria-label="Encuadre de la vista">
            <button aria-pressed={zoomMode === "garment"} onClick={() => setZoomMode("garment")}>Prenda entera</button>
            <button aria-pressed={zoomMode === "detail"} onClick={() => setZoomMode("detail")}>Estampado</button>
            {live && <button aria-pressed={zoomMode === "print"} onClick={() => { setSide("back"); setZoomMode("print"); }}>Impresión</button>}
            {sleeveArea && <button aria-pressed={zoomMode === "sleeve"} onClick={() => setZoomMode("sleeve")}>Manga</button>}
          </div>
          {zoomed && live && side === "back" && zoomMode !== "sleeve" && (
            <div className={editor.search}>
              <label>
                <Search size={18} />
                <input type="search" value={search} maxLength={80}
                  aria-label="Encuentra tu nombre" placeholder="Encuentra tu nombre"
                  onChange={(event) => {
                    setSearch(event.target.value);
                    if (event.target.value.trim()) setZoomMode("print");
                  }} />
              </label>
              <span role="status">{query
                ? !matchCount ? "Sin coincidencias" : `${matchCount} ${matchCount === 1 ? "coincidencia" : "coincidencias"}${namesLayout.needsProof && !namesLayout.lines.length ? " en la lista, pendiente de maquetar" : ""}`
                : example ? "Nombres de ejemplo" : `${namesLayout.names.length} nombres`}
                {matchCount > 0 && <span className="sr-only"> · {searchResults.join(", ")}</span>}
              </span>
            </div>
          )}
        </div>
        {zoomed && (
          <div className={editor.zoomWindow}>
            {zoomMode === "print" && live ? (
              <div className={editor.print} style={{ backgroundColor: (inkLight ?? 1) > .3 ? "#0b1830" : "#f4f0e7" }}>
                <LiveArtwork style={draft.designStyle} name={draft.name} year={draft.year} names={draft.names} color={draft.printColor} highlight={query} />
              </div>
            ) : (
              <div className={`${s.previewImage} ${editor.zoomCanvas}`} style={{
                transform: zoomMode === "sleeve" && sleeveArea
                  ? `translate(50%, 50%) scale(7) translate(-${sleeveArea.x}%, -${sleeveArea.y}%)`
                  : zoomMode === "detail" && color
                    ? `translate(50%, 50%) scale(${detailScale}) translate(-${focusX}%, -${focusY}%)` : undefined,
              }}>{renderPreview(true)}</div>
            )}
          </div>
        )}
        {zoomed && zoomMode === "detail" && side === "front" && draft.frontType !== "logo" && draft.frontText.length > 28 && (
          <p className={editor.chestCaption}>Texto del pecho · {draft.frontText}</p>
        )}
      </dialog>
    </>
  );
}
