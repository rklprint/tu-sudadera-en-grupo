import { layoutNames, shapePath } from "@/lib/name-layout";
import { FittedPrintText } from "./fitted-print-text";
export function LiveArtwork({
  style,
  name,
  year,
  names,
  color,
}: {
  style: string;
  name: string;
  year: string;
  names: string;
  color: string;
}) {
  const layout = layoutNames(style, names);
  return (
    <svg
      viewBox="0 0 380 430"
      role="img"
      aria-label={`${name || "Nombre"} · ${style === "x" ? "X" : style === "number27" ? "27" : "10"} · ${year}. ${layout.names.length} nombres${layout.needsProof ? ", revisar en maqueta" : ""}`}
      style={{ width: "100%", height: "100%" }}
    >
      <FittedPrintText text={name || "NOMBRE"} x={190} y={21} fontSize={30} maxWidth={360} fill={color} />
      <g transform="translate(10 50)" fill={color}>
        <path
          d={shapePath(style)}
          fillRule="evenodd"
          fill={layout.lines.length ? "none" : color}
          stroke={color}
          strokeWidth={layout.lines.length ? 1.5 : 0}
        />
        {layout.lines.map((line, i) => (
          <text
            key={i}
            x={line.x}
            y={line.y}
            textAnchor="middle"
            fontFamily="monospace"
            fontSize={layout.fontSize}
            fontWeight="600"
          >
            {line.text}
          </text>
        ))}
      </g>
      <FittedPrintText text={year} x={190} y={404} fontSize={32} maxWidth={360} fill={color} />
    </svg>
  );
}
