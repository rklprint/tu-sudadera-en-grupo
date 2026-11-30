"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { BotCheck } from "../_components/bot-check";
import {
  draftFromQuery,
  draftSummary,
  productForDraft,
  PRINT_INKS,
  readDraft,
  type DesignDraft,
} from "@/lib/design-draft";
import { CONTACT_EMAIL, inquiryWhatsappUrl } from "@/lib/contact";
import { BRAND } from "@/lib/brand";
import { trackProductEvent } from "@/lib/analytics";
import s from "../_components/launch.module.css";
type Readiness = {
  available: boolean;
  uploadsAvailable: boolean;
  siteKey: string | null;
};
export default function ConsultationPage() {
  const [ready, setReady] = useState<Readiness | null>(null),
    [design, setDesign] = useState<DesignDraft | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [reference, setReference] = useState("");
  const [token, setToken] = useState(""),
    [reset, setReset] = useState(0),
    [quantity, setQuantity] = useState(""),
    [group, setGroup] = useState(""),
    [date, setDate] = useState("");
  const requestKey = useRef("");
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    let initial: DesignDraft | null = null;
    try {
      initial = readDraft(
        JSON.parse(sessionStorage.getItem("tsg.consult.design") || "null"),
      );
    } catch {
      /* Contact remains usable. */
    }
    if (query.has("productSlug") || query.has("designStyle"))
      initial = draftFromQuery(query);
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setDesign(initial);
        setQuantity(initial?.quantity ? String(initial.quantity) : "");
      }
    });
    requestKey.current = crypto.randomUUID();
    const controller = new AbortController();
    fetch("/api/consultas", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setReady)
      .catch(() => {
        if (!controller.signal.aborted)
          setReady({
            available: false,
            uploadsAvailable: false,
            siteKey: null,
          });
      });
    void trackProductEvent("presupuesto_started");
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !form.current) return;
    setError("");
    setBusy(true);
    const data = new FormData(form.current);
    try {
      const response = await fetch("/api/consultas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(data),
          requestKey: requestKey.current,
          privacyAccepted: data.get("privacyAccepted") === "on",
          turnstileToken: token,
          quantity: quantity ? Number(quantity) : null,
          design,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.received || !result.reference)
        throw new Error(
          result.error ||
            "No podemos confirmar la recepción. Vuelve a intentarlo.",
        );
      setReference(result.reference);
      try {
        sessionStorage.removeItem("tsg.consult.design");
      } catch {
        /* Receipt is already durable. */
      }
      void trackProductEvent("presupuesto_submitted", {
        source: "consultation",
        quantity: quantity ? Number(quantity) : null,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se ha podido confirmar la recepción. Vuelve a enviar desde esta página.",
      );
      setReset((x) => x + 1);
    } finally {
      setBusy(false);
    }
  }
  const product = design && productForDraft(design);
  const wa = inquiryWhatsappUrl({
    product: product?.name || "Por decidir",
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
  });
  const contactOptions = (
    <div className={s.actions}>
      <a className={s.button} href={wa} target="_blank" rel="noopener noreferrer" data-contact-source="consultation">
        Preparar mensaje en WhatsApp ↗
      </a>
      <a className={s.secondary} href={`mailto:${CONTACT_EMAIL}`}>Escribir por email</a>
    </div>
  );
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <div className={s.intro}>
          <span className={s.eyebrow}>Hablemos de vuestro grupo</span>
          <h1>
            {reference
              ? "Consulta recibida."
              : "Presupuesto para vuestro grupo"}
          </h1>
          <p>
            {reference
              ? "Hemos guardado tu solicitud. Revisaremos los detalles para preparar una propuesta contigo."
              : "Cuéntanos qué prenda os gusta y cuántos sois. Si todavía estáis decidiendo el diseño o la cantidad, también podemos orientaros."}
          </p>
        </div>
        {reference ? (
          <section className={`${s.aside} ${s.privateMain}`} role="status">
            <h2>Referencia {reference}</h2>
            <p>
              La consulta no confirma un pedido ni inicia un pago. Conserva esta
              referencia para contactar con nosotros.
            </p>
            <p>
              La recepción está registrada aunque el aviso por correo pueda
              demorarse.
            </p>
            <div className={s.actions}>
              <Link className={s.button} href="/">
                Volver al inicio
              </Link>
              <a
                data-contact-source="presupuesto_recibido"
                href={`https://wa.me/34641228861?text=${encodeURIComponent(`Hola, quiero comentar mi consulta ${reference}.`)}`}
                className={s.secondary}
                target="_blank"
                rel="noopener noreferrer"
              >
                Comentar por WhatsApp
              </a>
            </div>
          </section>
        ) : (
          <div className={s.formLayout}>
            {ready?.available ? <form ref={form} onSubmit={submit} aria-busy={busy}>
              <div className={s.twoCol}>
                <label className={s.field}>
                  Tu nombre *
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                  />
                </label>
                <label className={s.field}>
                  Nombre del grupo
                  <input
                    name="groupName"
                    maxLength={120}
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                    autoComplete="organization"
                  />
                </label>
              </div>
              <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                <legend style={{ marginBottom: 12 }}>
                  ¿Cómo podemos responderte? Indica al menos una opción.
                </legend>
                <div className={s.twoCol}>
                  <label className={s.field}>
                    Email
                    <input
                      name="email"
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                    />
                  </label>
                  <label className={s.field}>
                    Teléfono / WhatsApp
                    <input
                      name="phone"
                      type="tel"
                      maxLength={30}
                      autoComplete="tel"
                    />
                  </label>
                </div>
              </fieldset>
              <div className={s.twoCol}>
                <label className={s.field}>
                  Cantidad aproximada
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Por confirmar"
                    inputMode="numeric"
                  />
                </label>
                <label className={s.field}>
                  Fecha del evento
                  <input
                    name="desiredDate"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              </div>
              <label className={s.field}>
                Destino del envío
                <input
                  name="destination"
                  maxLength={180}
                  placeholder="Localidad o código postal, si lo sabéis"
                />
              </label>
              <label className={s.field}>
                ¿Qué tenéis en mente?
                <textarea
                  name="notes"
                  maxLength={3000}
                  rows={5}
                  placeholder="Prenda, idea de diseño, dudas o detalles que quieras contarnos."
                />
              </label>
              <div hidden aria-hidden="true">
                <label>
                  Web
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <label className={s.check}>
                <input name="privacyAccepted" type="checkbox" required />
                <span>
                  He leído la{" "}
                  <Link href="/privacidad">política de privacidad</Link> y
                  acepto el tratamiento de mis datos para gestionar esta
                  consulta.
                </span>
              </label>
              {ready?.available && ready.siteKey && (
                <BotCheck
                  siteKey={ready.siteKey}
                  onToken={setToken}
                  resetKey={reset}
                />
              )}
              <p className={s.muted}>
                No hace falta enviar datos de todos los integrantes. No
                utilizaremos esta consulta como suscripción comercial.
              </p>
              {error && (
                <p className={s.error} role="alert">
                  {error}
                </p>
              )}
              {design?.frontLogo && !ready.uploadsAvailable ? (
                <p className={s.notice}>
                  La recepción de logos aún no está disponible.{" "}
                  <button
                    type="button"
                    className={s.quiet}
                    onClick={() =>
                      setDesign((d) => (d ? { ...d, frontLogo: "" } : null))
                    }
                  >
                    Continuar sin el archivo
                  </button>
                </p>
              ) : null}
              <button
                className={s.button}
                disabled={
                  busy ||
                  !ready?.available ||
                  !token ||
                  Boolean(design?.frontLogo && !ready.uploadsAvailable)
                }
              >
                {busy ? "Guardando consulta…" : "Enviar consulta"}
              </button>
              <small>
                Solo mostraremos la confirmación cuando la solicitud quede
                registrada.
              </small>
            </form> : (
              <section className={s.manualInquiry} aria-label="Consultar con el equipo">
                <h2>Habla con el equipo</h2>
                <p>{design
                  ? "El mensaje incluye la prenda, el color y los acabados que has elegido. Puedes revisarlo en WhatsApp antes de enviarlo."
                  : "Puedes escribirnos por WhatsApp o por email. En WhatsApp te dejamos un mensaje preparado para que lo revises y añadas tu idea."}</p>
                {contactOptions}
                <details>
                  <summary>Añadir detalles al mensaje</summary>
                  <label className={s.field}>Nombre del grupo
                    <input maxLength={120} value={group} onChange={(e) => setGroup(e.target.value)} autoComplete="organization" />
                  </label>
                  <div className={s.twoCol}>
                    <label className={s.field}>Cantidad aproximada
                      <input type="number" min={1} max={10000} inputMode="numeric" placeholder="Por confirmar" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                    </label>
                    <label className={s.field}>Fecha del evento
                      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </label>
                  </div>
                </details>
              </section>
            )}
            <aside className={s.aside}>
              <h2 style={{ fontSize: 28 }}>Tu punto de partida</h2>
              {design ? (
                <>
                  <p>{draftSummary(design, productForDraft(design))}</p>
                  <div className={s.actions}>
                    <Link
                      href="/personalizador?edit=1"
                      onClick={() => {
                        try {
                          localStorage.setItem(
                            "tsg.design.v2",
                            JSON.stringify({ savedAt: Date.now(), design }),
                          );
                        } catch {
                          /* The existing session copy is retained. */
                        }
                      }}
                    >
                      Modificar idea
                    </Link>
                    <button
                      type="button"
                      className={s.quiet}
                      onClick={() => {
                        setDesign(null);
                        try {
                          sessionStorage.removeItem("tsg.consult.design");
                        } catch {}
                      }}
                    >
                      Consultar sin diseño
                    </button>
                  </div>
                  {design.frontLogo && (
                    <p className={s.muted}>
                      {ready?.available && ready.uploadsAvailable
                        ? "El formulario adjunta tu logo. Si usas WhatsApp, adjúntalo en la conversación."
                        : "Adjunta el logo en la conversación si quieres que el equipo lo revise."}
                    </p>
                  )}
                </>
              ) : (
                <p>
                  No has añadido un diseño. Puedes consultar igualmente o{" "}
                  <Link href="/personalizador">probar el personalizador</Link>.
                </p>
              )}
              <p className={s.muted}>{BRAND.approval}</p>
              <p className={s.muted}>{BRAND.delivery}</p>
              {ready?.available && contactOptions}
            </aside>
          </div>
        )}
      </main>
      <LaunchFooter />
    </div>
  );
}
