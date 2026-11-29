"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_CATALOG, type CatalogProduct } from "@/lib/catalog";
import {
  DEFAULT_DRAFT,
  PRINT_INKS,
  DRAFT_KEY,
  draftFromQuery,
  draftSummary,
  productForDraft,
  saveDraft,
  selectionForDraft,
  storedDraft,
  type DesignDraft,
} from "@/lib/design-draft";
import { pricingForSelection } from "@/lib/commercial";
import { layoutNames, supportsLiveDesign } from "@/lib/name-layout";
import { prepareLogo } from "@/lib/client-logo";
import { extraPrice, DEFAULT_EXTRAS } from "@/lib/customization-catalog";
import { BRAND } from "@/lib/brand";
import { trackProductEvent } from "@/lib/analytics";
import { ProductPreview } from "../_components/product-preview";
import { SizeGuide } from "../_components/size-guide";
import s from "../_components/launch.module.css";

const STEPS = [
  "Prenda y color",
  "Espalda",
  "Delantera y extras",
  "Cantidad",
  "Resumen",
];
const INKS = PRINT_INKS;
const euros = (cents: number) =>
  (cents / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" });
export function Personalizer() {
  const router = useRouter();
  const [draft, setDraft] = useState<DesignDraft>({ ...DEFAULT_DRAFT });
  const [catalog, setCatalog] =
    useState<readonly CatalogProduct[]>(DEFAULT_CATALOG);
  const [saved, setSaved] = useState<DesignDraft | null>(null);
  const [step, setStep] = useState(0);
  const [side, setSide] = useState<"front" | "back">("back");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [share, setShare] = useState<{
    url: string;
    token: string;
    revokeKey: string;
    expiresAt: number;
  } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [catalogNotice, setCatalogNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const query = new URLSearchParams(location.search);
      const incoming = draftFromQuery(query);
      let editing: DesignDraft | null = null;
      try {
        if (query.get("edit") === "1")
          editing = storedDraft(localStorage.getItem(DRAFT_KEY));
      } catch {}
      setDraft(editing || incoming);
      try {
        setSaved(storedDraft(localStorage.getItem(DRAFT_KEY)));
        if (!storedDraft(localStorage.getItem(DRAFT_KEY)))
          localStorage.removeItem(DRAFT_KEY);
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
    const controller = new AbortController();
    fetch("/api/catalogo", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (Array.isArray(data.products) && data.products.length)
          setCatalog(data.products);
        else throw new Error();
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCatalogNotice(
            "Mostramos el catálogo de referencia. Confirmaremos disponibilidad y precio al preparar la propuesta.",
          );
      });
    void trackProductEvent("personalizador_started");
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  const product = productForDraft(draft, catalog);
  const color = product?.colors.find((c) => c.name === draft.color);
  const designs =
    product?.designs?.filter(
      (d) => d.active && d.products.includes(product.slug),
    ) || [];
  const design = designs.find((d) => d.id === draft.designStyle);
  const live = Boolean(
    design &&
      supportsLiveDesign(design.id, design.file) &&
      draft.rendering === "live",
  );
  const namesLayout = layoutNames(draft.designStyle, draft.names);
  const selection = product ? selectionForDraft(draft, product) : null;
  const pricing =
    product && selection && draft.quantity
      ? pricingForSelection(product, draft.quantity, selection)
      : null;
  const unit = pricing?.quotedUnitPriceCents ?? null;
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
    setDraft((current) => ({ ...current, ...patch }));
    setMessage("");
    setError("");
  }
  function chooseProduct(p: CatalogProduct) {
    update({ productSlug: p.slug });
    void trackProductEvent("producto_selected", { product_slug: p.slug });
  }
  function go(index: number) {
    setStep(index);
    if (index === 1) setSide("back");
    if (index === 2) setSide("front");
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      if (window.innerWidth < 900)
        heading.current?.scrollIntoView({
          block: "start",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        });
    });
    void trackProductEvent("personalizador_step", { step: index + 1 });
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
    try {
      sessionStorage.setItem("tsg.consult.design", JSON.stringify(draft));
      void trackProductEvent("personalizador_completed", {
        product_slug: draft.productSlug,
        quantity: draft.quantity,
      });
      router.push("/presupuesto");
    } catch {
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
      const response = await fetch("/api/disenos-compartidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ design: draft }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "No se ha podido crear el enlace.");
      const item = {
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
      localStorage.removeItem("tsg.share.owner");
      setMessage("Enlace desactivado.");
    } catch {
      setError("No se pudo desactivar el enlace. Vuelve a intentarlo.");
    }
  }
  const preview =
    product && color ? (
      <ProductPreview
        product={product}
        color={color}
        side={side}
        design={design}
        summary={draftSummary(draft, product)}
        overlay={{
          frontType: draft.frontType,
          frontText: draft.frontText,
          frontLogo: draft.frontLogo,
          printColor: draft.printColor,
          backName: draft.name,
          backLines: [],
          ...(live ? { live: { year: draft.year, names: draft.names } } : {}),
        }}
        sleeve={{
          type: draft.sleeveFlag,
          detail: draft.sleeveDetail,
          technique: draft.sleeveTechnique,
        }}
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
      {saved && (
        <div className={s.saved}>
          <span>Tienes una idea guardada en este navegador.</span>
          <button
            className={s.quiet}
            onClick={() => {
              setDraft(saved);
              setMessage("Borrador recuperado.");
            }}
          >
            Recuperar
          </button>
          <button className={s.quiet} onClick={removeSaved}>
            Eliminar guardado
          </button>
        </div>
      )}
      <ol className={s.steps} aria-label="Pasos del personalizador">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              className={s.step}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              <b>{i + 1}</b>
              {label}
            </button>
          </li>
        ))}
      </ol>
      <div className={s.config}>
        <aside className={s.preview} aria-label="Vista de la prenda">
          <div className={s.previewTop}>
            <div className={s.toggle}>
              <button
                aria-pressed={side === "front"}
                onClick={() => setSide("front")}
              >
                Delante
              </button>
              <button
                aria-pressed={side === "back"}
                onClick={() => setSide("back")}
              >
                Espalda
              </button>
            </div>
            <button
              className={s.quiet}
              onClick={() => dialog.current?.showModal()}
            >
              Ampliar ↗
            </button>
          </div>
          <div className={s.previewImage}>{preview}</div>
          <p className={s.previewCaption}>
            {product?.model || "Prenda"} · {draft.color}
            <br />
            Vista orientativa. Ajustaremos tamaño y contraste en la maqueta
            final.
          </p>
        </aside>
        <section className={s.panel} aria-label={STEPS[step]}>
          <div>
            <span className={s.eyebrow}>Paso {step + 1} de 5</span>
            <h2 ref={heading} tabIndex={-1}>
              {STEPS[step]}
            </h2>
          </div>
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
              <div className={s.options} aria-label="Tipo de prenda">
                {catalog
                  .filter((p) => p.active)
                  .map((p) => (
                    <button
                      className={s.option}
                      key={p.slug}
                      aria-pressed={p.slug === draft.productSlug}
                      onClick={() => chooseProduct(p)}
                    >
                      {p.name}
                      <br />
                      <small>{p.model}</small>
                    </button>
                  ))}
              </div>
              {catalogNotice && <p className={s.muted}>{catalogNotice}</p>}
              <h3>Color · {draft.color}</h3>
              <div className={s.colors} aria-label="Color de la prenda">
                {product?.colors.map((c) => (
                  <button
                    className={s.color}
                    key={c.name}
                    aria-label={c.name}
                    title={c.name}
                    aria-pressed={draft.color === c.name}
                    onClick={() => {
                      update({ color: c.name });
                      void trackProductEvent("color_selected", {
                        color: c.name,
                      });
                    }}
                  >
                    <span style={{ background: c.value }} />
                  </button>
                ))}
              </div>
              {product && !color && (
                <p className={s.notice}>
                  El color anterior no está disponible en esta prenda. Elige
                  otro para continuar.
                </p>
              )}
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
              <div className={s.designOptions} aria-label="Diseño de espalda">
                {designs.map((d) => (
                  <button
                    className={s.designOption}
                    key={d.id}
                    aria-pressed={draft.designStyle === d.id}
                    onClick={() =>
                      update({ designStyle: d.id, rendering: "live" })
                    }
                  >
                    <Image
                      unoptimized
                      src={d.thumbnail || d.file}
                      alt=""
                      width={120}
                      height={120}
                    />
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
                      Un nombre por línea. Es opcional para la consulta; no
                      necesitas recopilarlos todos ahora.
                    </small>
                  </label>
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
              <h3>Color del estampado</h3>
              <div className={s.colors}>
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
              <Link href="/presupuesto">
                Tengo un diseño propio o necesito ayuda ↗
              </Link>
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
                    onClick={() =>
                      update({
                        frontType: type,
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
                      })
                    }
                  >
                    {["Coordenadas", "Nombre / texto", "Mi logo"][i]}
                  </button>
                ))}
              </div>
              {draft.frontType === "logo" ? (
                <label className={s.field}>
                  Logo del pecho
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        update({ frontLogo: await prepareLogo(file) });
                      } catch (err) {
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Imagen no válida.",
                        );
                      }
                      e.target.value = "";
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
                      onClick={() => update({ frontLogo: "" })}
                    >
                      Quitar logo
                    </button>
                  )}
                </label>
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
                          <small>
                            Montaje pendiente. Te pediremos el archivo al
                            revisar la propuesta.
                          </small>
                        </label>
                      )}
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
              <dl className={s.summary}>
                {[
                  ["Prenda", product?.name || draft.productSlug],
                  ["Color", draft.color],
                  ["Espalda", design?.name || "Por definir"],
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
              <button
                className={s.button}
                disabled={!product || !color || !design}
                onClick={consult}
              >
                Consultar esta idea ↗
              </button>
              <div className={s.actions}>
                <button className={s.secondary} onClick={save}>
                  Guardar en este navegador
                </button>
              </div>
              <details>
                <summary>Compartir con el grupo</summary>
                <div className={s.shareActions} style={{ marginTop: 16 }}>
                  <p className={s.muted}>
                    Se crea una copia de solo lectura durante 7 días. Cualquiera
                    con el enlace podrá ver los nombres y el logo incluidos. Tus
                    datos de contacto no se comparten.
                  </p>
                  {share ? (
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
                          void trackProductEvent("contact_whatsapp_clicked", {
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
              </details>
            </>
          )}
          <div className={s.panelNav}>
            <button
              className={s.quiet}
              disabled={step === 0}
              onClick={() => go(step - 1)}
            >
              ← Anterior
            </button>
            {step < 4 && (
              <button className={s.button} onClick={() => go(step + 1)}>
                Continuar →
              </button>
            )}
          </div>
        </section>
      </div>
      <dialog
        className={s.dialog}
        ref={dialog}
        aria-label="Vista ampliada de la prenda"
      >
        <button
          className={s.secondary}
          autoFocus
          onClick={() => dialog.current?.close()}
        >
          Cerrar ✕
        </button>
        <div className={s.previewImage}>{preview}</div>
      </dialog>
    </>
  );
}
