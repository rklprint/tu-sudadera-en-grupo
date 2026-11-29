"use client";
import { useEffect, useState } from "react";
import { ProductPreview } from "../../_components/product-preview";
import type { CatalogProduct } from "@/lib/catalog";
import { draftSummary, readDraft, type DesignDraft } from "@/lib/design-draft";
import s from "../../_components/launch.module.css";
export function SharedDesign({ token }: { token: string }) {
  const [data, setData] = useState<{
      design: DesignDraft;
      product: CatalogProduct;
      expiresAt: number;
    } | null>(null),
    [error, setError] = useState(""),
    [side, setSide] = useState<"front" | "back">("back");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/disenos-compartidos/${encodeURIComponent(token)}`, {
      signal: controller.signal,
      referrerPolicy: "no-referrer",
      cache: "no-store",
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !readDraft(d.design))
          throw new Error(d.error || "El enlace no está disponible.");
        setData(d);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [token]);
  if (error)
    return (
      <p className={s.notice} role="alert">
        {error} Pide a quien lo creó que comparta una nueva copia.
      </p>
    );
  if (!data) return <p role="status">Abriendo la idea…</p>;
  const d = data.design,
    color = data.product.colors.find((c) => c.name === d.color),
    design = data.product.designs?.find((x) => x.id === d.designStyle);
  return (
    <div className={s.config}>
      <div className={s.preview}>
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
        <div className={s.previewImage}>
          {color && (
            <ProductPreview
              product={data.product}
              color={color}
              side={side}
              design={design}
              summary={draftSummary(d, data.product)}
              overlay={{
                frontType: d.frontType,
                frontText: d.frontText,
                frontLogo: d.frontLogo,
                printColor: d.printColor,
                backName: d.name,
                backLines: [],
                ...(d.rendering === "live"
                  ? { live: { year: d.year, names: d.names } }
                  : {}),
              }}
              sleeve={{
                type: d.sleeveFlag,
                detail: d.sleeveDetail,
                technique: d.sleeveTechnique,
              }}
              onLoad={() => {}}
              onAssetError={() =>
                setError("No se ha podido cargar una imagen.")
              }
            />
          )}
        </div>
      </div>
      <div className={s.panel}>
        <h2>{data.product.name}</h2>
        <p>{draftSummary(d, data.product)}</p>
        <p className={s.notice}>
          Disponible hasta el{" "}
          {new Date(data.expiresAt).toLocaleDateString("es-ES")}, salvo que
          quien lo creó desactive antes el enlace.
        </p>
        <p>
          Los colores y tamaños son orientativos. El equipo revisará la
          composición en la maqueta antes de producir.
        </p>
        {d.names && (
          <details>
            <summary>Ver listado completo de nombres</summary>
            <p style={{ whiteSpace: "pre-line" }}>{d.names}</p>
          </details>
        )}
      </div>
    </div>
  );
}
