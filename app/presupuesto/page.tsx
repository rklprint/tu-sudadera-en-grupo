"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LaunchHeader, LaunchFooter } from "../_components/launch-shell";
import { BotCheck } from "../_components/bot-check";
import {
  draftFromQuery,
  draftSummary,
  productForDraft,
  draftInquiry,
  readDraft,
  type DesignDraft,
} from "@/lib/design-draft";
import { inquiryEmailUrl, inquiryWhatsappUrl } from "@/lib/contact";
import { DEFAULT_CATALOG } from "@/lib/catalog";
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
    [interest, setInterest] = useState(""),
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
    const fromPrices = query.has("prenda");
    const chosenProduct = DEFAULT_CATALOG.find((item) => item.slug === query.get("prenda"));
    if (fromPrices) initial = null;
    else if (query.has("productSlug") || query.has("designStyle"))
      initial = draftFromQuery(query);
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setDesign(initial);
        setInterest(chosenProduct?.name || "");
        const amount = fromPrices ? Number(query.get("quantity")) : initial?.quantity;
        setQuantity(amount && Number.isInteger(amount) && amount >= 1 && amount <= 10000 ? String(amount) : "");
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
    if (!design && interest) {
      data.set("notes", [`Prenda: ${interest}`, data.get("notes")].filter(Boolean).join("\n"));
    }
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
          design: currentDesign,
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
  const validQuantity = !quantity || (Number.isInteger(Number(quantity)) && Number(quantity) >= 1 && Number(quantity) <= 10000);
  const currentDesign = design && { ...design, quantity: quantity && validQuantity ? Number(quantity) : null };
  const inquiry = draftInquiry(currentDesign, product, quantity, group, date, interest);
  const selectedProduct = product || DEFAULT_CATALOG.find((item) => item.name === interest);
  const priceQuery = {
    productSlug: selectedProduct?.slug,
    quantity: validQuantity && quantity ? quantity : undefined,
  };
  const garmentField = !design && (
    <label className={s.field}>Prenda
      <select value={interest} onChange={(event) => setInterest(event.target.value)}>
        <option value="">Por decidir</option>
        {DEFAULT_CATALOG.map((item) => <option key={item.slug}>{item.name}</option>)}
        <option>Sudaderas y camisetas</option>
      </select>
    </label>
  );
  const contactOptions = !validQuantity ? (
    <p className={s.error} role="alert">Indica entre 1 y 10.000 prendas o deja la cantidad en blanco.</p>
  ) : (
    <div className={s.actions}>
      <a className={s.button} href={inquiryWhatsappUrl(inquiry)} target="_blank" rel="noopener noreferrer" data-contact-source="consultation">
        Preparar mensaje en WhatsApp ↗
      </a>
      <a className={s.secondary} href={inquiryEmailUrl(inquiry)}>Escribir por email</a>
    </div>
  );
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <div className={s.intro}>
          <h1>
            {reference
              ? "Consulta recibida."
              : "Presupuesto para vuestro grupo"}
          </h1>
          <p>
            {reference
              ? "Hemos guardado tu solicitud. Revisaremos los detalles para preparar una propuesta contigo."
              : ready?.available ? "Cuéntanos vuestra idea y cómo podemos contactar contigo."
              : "Rellena lo que ya sepas. Podrás revisar el mensaje en WhatsApp o en tu correo antes de enviarlo."}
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
              {garmentField}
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
                  maxLength={!design && interest ? 3000 - interest.length - 9 : 3000}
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
                <div>
                  <p className={s.error} role="alert">{error}</p>
                  <p>Puedes volver a intentarlo o continuar con tu selección por WhatsApp.</p>
                  {contactOptions}
                </div>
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
                {currentDesign && <p className={s.notice}>{draftSummary(currentDesign, product || undefined)}</p>}
                <div className={s.twoCol}>
                  {garmentField}
                  <label className={s.field}>Cantidad aproximada
                    <input type="number" min={1} max={10000} inputMode="numeric" placeholder="Por confirmar"
                      aria-invalid={!validQuantity} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                  </label>
                </div>
                <div className={s.twoCol}>
                  <label className={s.field}>Nombre del grupo
                    <input maxLength={120} placeholder="Ej. Promoción 2027" value={group} onChange={(e) => setGroup(e.target.value)} autoComplete="organization" />
                  </label>
                  <label className={s.field}>Fecha del evento
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </label>
                </div>
                {contactOptions}
              </section>
            )}
            <aside className={`${s.aside} ${s.quoteAside}`}>
              <h2>{currentDesign ? "Vuestro diseño" : "¿Cuánto cuesta?"}</h2>
              {currentDesign ? (
                <>
                  {ready?.available && <p>{draftSummary(currentDesign, product || undefined)}</p>}
                  <div className={s.actions}>
                    <Link
                      prefetch={false}
                      href="/personalizador?edit=consulta"
                      onClick={(event) => {
                        try {
                          sessionStorage.setItem("tsg.consult.design", JSON.stringify(currentDesign));
                        } catch {
                          event.preventDefault();
                          setError("Activa el almacenamiento de esta pestaña para volver a editar la idea.");
                        }
                      }}
                    >
                      Modificar idea
                    </Link>
                    <button
                      type="button"
                      className={s.quiet}
                      onClick={() => {
                        setInterest(product?.name || "");
                        setDesign(null);
                        try {
                          sessionStorage.removeItem("tsg.consult.design");
                        } catch {}
                      }}
                    >
                      Consultar sin diseño
                    </button>
                  </div>
                  {currentDesign.frontLogo && (
                    <p className={s.muted}>
                      {ready?.available && ready.uploadsAvailable
                        ? "El formulario adjunta tu logo. Si usas WhatsApp, adjúntalo en la conversación."
                        : "Adjunta el logo en la conversación si quieres que el equipo lo revise."}
                    </p>
                  )}
                </>
              ) : (
                <div className={s.quoteLinks}>
                  <Link prefetch={false} href={{ pathname: "/precios", query: priceQuery, hash: "precios" }}>Calcular precio con IVA ↗</Link>
                  <Link prefetch={false} href={{ pathname: "/personalizador", query: priceQuery }}>Probar el personalizador ↗</Link>
                </div>
              )}
              {error && !ready?.available && <p role="alert" className={s.error}>{error}</p>}
              <p className={s.muted}>{BRAND.approval}</p>
              <p className={s.muted}>{BRAND.delivery}</p>
              {ready?.available && !error && contactOptions}
            </aside>
          </div>
        )}
      </main>
      <LaunchFooter />
    </div>
  );
}
