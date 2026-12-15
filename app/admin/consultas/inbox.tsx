"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ProductPreview } from "../../_components/product-preview";
import type { CatalogProduct } from "@/lib/catalog";
import { readCommercialSnapshot } from "@/lib/commercial";
import { readDraft } from "@/lib/design-draft";
import s from "../../_components/launch.module.css";
type Consultation = {
  id: string;
  name: string;
  email: string;
  phone: string;
  group_name: string;
  desired_date: string;
  destination: string;
  notes: string;
  quantity: number | null;
  configuration_json: string | null;
  commercial_json: string | null;
  product_json: string | null;
  logo_key: string | null;
  status: string;
  notification_status: string;
  created_at: number;
};
const STATUSES = [
  ["new", "Nueva"],
  ["contacted", "Contactada"],
  ["proposal", "Propuesta"],
  ["closed", "Cerrada"],
];
export function ConsultationInbox() {
  const [items, setItems] = useState<Consultation[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/admin/consultas", { signal: c.signal, cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setItems(d.consultations);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      })
      .finally(() => setLoading(false));
    return () => c.abort();
  }, []);
  async function status(id: string, status: string) {
    try {
      const r = await fetch("/api/admin/consultas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!r.ok) throw new Error();
      setItems((old) => old.map((c) => (c.id === id ? { ...c, status } : c)));
    } catch {
      setError("No se pudo guardar el estado.");
    }
  }
  return (
    <div className={s.fields}>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status">Cargando consultas…</p>
      ) : !items.length ? (
        <p>No hay consultas registradas.</p>
      ) : (
        <p className={s.muted}>
          Las 100 consultas más recientes. El estado del email es independiente
          de la recepción registrada aquí.
        </p>
      )}
      {items.map((c) => {
        let draft = null,
          product: CatalogProduct | null = null,
          commercial = null;
        try {
          draft = readDraft(JSON.parse(c.configuration_json || "null"));
          product = JSON.parse(c.product_json || "null");
          commercial = readCommercialSnapshot(
            JSON.parse(c.commercial_json || "null"),
          );
        } catch {
          /* Older malformed content is displayed as notes only. */
        }
        return (
          <details className={s.aside} key={c.id}>
            <summary>
              <strong>
                {c.name} · {c.id}
              </strong>{" "}
              · {STATUSES.find((x) => x[0] === c.status)?.[1]} ·{" "}
              {new Date(c.created_at).toLocaleDateString("es-ES")}
            </summary>
            <div className={s.fields} style={{ marginTop: 20 }}>
              <div className={s.actions}>
                {c.email && <a href={`mailto:${c.email}`}>{c.email}</a>}
                {c.phone && (
                  <a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>
                    {c.phone}
                  </a>
                )}
              </div>
              <label className={s.field}>
                Estado
                <select
                  value={c.status}
                  onChange={(e) => status(c.id, e.target.value)}
                >
                  {STATUSES.map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Aviso por email:{" "}
                {c.notification_status === "sent"
                  ? "enviado"
                  : c.notification_status === "failed"
                    ? "fallido; revisar proveedor"
                    : "pendiente"}
              </p>
              <p>
                Grupo: {c.group_name || "Por confirmar"} · Cantidad:{" "}
                {c.quantity ?? "Por confirmar"}
                <br />
                Fecha: {c.desired_date || "Por confirmar"} · Destino:{" "}
                {c.destination || "Por confirmar"}
              </p>
              <p style={{ whiteSpace: "pre-wrap" }}>{c.notes}</p>
              {draft && (
                <>
                  <h3>Configuración guardada · v{draft.version}</h3>
                  {product &&
                    product.colors.find(
                      (color) => color.name === draft.color,
                    ) && (
                      <div className={s.twoCol}>
                        {(["front", "back"] as const).map((side) => (
                          <ProductPreview
                            key={side}
                            product={product!}
                            color={
                              product!.colors.find(
                                (color) => color.name === draft!.color,
                              )!
                            }
                            side={side}
                            design={product!.designs?.find(
                              (d) => d.id === draft!.designStyle,
                            )}
                            summary="Diseño de la consulta"
                            overlay={{
                              frontType: draft!.frontType,
                              frontText: draft!.frontText,
                              printColor: draft!.printColor,
                              backName: draft!.name,
                              backLines: [],
                              ...(draft!.rendering === "live"
                                ? {
                                    live: {
                                      year: draft!.year,
                                      names: draft!.names,
                                    },
                                  }
                                : {}),
                            }}
                            sleeve={{
                              type: draft!.sleeveFlag,
                              detail: draft!.sleeveDetail,
                              technique: draft!.sleeveTechnique,
                            }}
                            onLoad={() => {}}
                            onAssetError={() => {}}
                          />
                        ))}
                      </div>
                    )}
                  {commercial && (
                    <p>
                      Precio guardado:{" "}
                      {commercial.quotedUnitPriceCents === null
                        ? "a consultar"
                        : (
                            commercial.quotedUnitPriceCents / 100
                          ).toLocaleString("es-ES", {
                            style: "currency",
                            currency: "EUR",
                          }) + " / prenda · IVA incluido"}
                    </p>
                  )}
                  <p>
                    {draft.productSlug} · {draft.color} · {draft.designStyle} ·{" "}
                    {draft.rendering === "live"
                      ? "composición editable"
                      : "referencia original"}
                    <br />
                    Pecho: {draft.frontType} · {draft.frontText} ·{" "}
                    {draft.frontTechnique}
                    <br />
                    Manga: {draft.sleeveFlag} · {draft.sleeveDetail} ·{" "}
                    {draft.sleeveTechnique}
                    <br />
                    Nombre: {draft.name} · Año: {draft.year}
                  </p>
                  <details>
                    <summary>Listado de nombres</summary>
                    <p style={{ whiteSpace: "pre-wrap" }}>
                      {draft.names || "Sin listado"}
                    </p>
                  </details>
                </>
              )}
              {c.logo_key && (
                <Image
                  unoptimized
                  src={`/api/admin/consultas/${c.id}/logo`}
                  alt="Logo adjunto a la consulta"
                  width={240}
                  height={240}
                  style={{ objectFit: "contain" }}
                />
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
