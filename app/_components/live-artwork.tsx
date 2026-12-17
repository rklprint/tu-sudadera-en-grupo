"use client";

import { memo, useMemo } from "react";
import { artworkLayout, matchesName, shapePath } from "@/lib/name-layout";
import { FittedPrintText } from "./fitted-print-text";
import s from "./live-artwork.module.css";

type ArtworkProps = {
  style: string;
  name: string;
  year: string;
  names: string;
  color: string;
  highlight?: string;
};

/** Rendering is shared by the garment, the design picker and the print loupe.
 * Only the preview substitutes examples; the saved list remains untouched. */
export const LiveArtwork = memo(function LiveArtwork({
  style, name, year, names, color, highlight = "",
}: ArtworkProps) {
  const layout = useMemo(() => artworkLayout(style, names), [style, names]);
  const label = style === "x" ? "X" : style === "number27" ? "27" : "10";
  const count = layout.example ? "Nombres de ejemplo" : layout.names.length + (layout.names.length === 1 ? " nombre" : " nombres");
  const search = highlight.trim();
  return (
    <svg
      viewBox="0 0 380 430"
      role="img"
      aria-label={`${name || "Nombre"} · ${label} · ${year}. ${count}${layout.needsProof ? ", revisar en maqueta" : ""}`}
      className={s.artwork}
      data-example={layout.example || undefined}
      style={{ width: "100%", height: "100%", color }}
    >
      <FittedPrintText text={name || "NOMBRE"} x={190} y={21} fontSize={34} maxWidth={360} fill="currentColor" />
      <g transform="translate(10 50)" fill="currentColor">
        <path d={shapePath(style)} fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
        <g key={style} className={s.list} fontSize={layout.fontSize} textAnchor="middle">
          {layout.lines.map((line, i) => (
            <text key={i} x={line.x} y={line.y}>
              {search ? line.members.map((member, index) => (
                <tspan key={index}>
                  {index > 0 && " · "}
                  <tspan className={matchesName(member, search) ? s.match : undefined}>{member}</tspan>
                </tspan>
              )) : line.text}
            </text>
          ))}
        </g>
      </g>
      <FittedPrintText text={year} x={190} y={404} fontSize={34} maxWidth={360} fill="currentColor" />
    </svg>
  );
});
