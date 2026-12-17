"use client";
import { useState } from "react";
import s from "./size-guide.module.css";

type Row = { size: string; widthCm: number; lengthCm: number };
function difference(value: number) {
  return value === 0 ? "igual" : Math.abs(value) + " cm " + (value > 0 ? "más" : "menos");
}

export function SizeComparison({ rows, shirt }: { rows: readonly Row[]; shirt: boolean }) {
  const [a, setA] = useState(rows.find(r => r.size === "M") ?? rows[0]);
  const [b, setB] = useState(rows.find(r => r.size === "L") ?? rows[1]);
  const outline = shirt
    ? "M-14 3 Q0 16 14 3 L32 9 56 33 42 46 30 36 30 83 -30 83 -30 36 -42 46 -56 33 -32 9Z"
    : "M-14 3 Q-17 -17 0 -18 Q17 -17 14 3 L32 9 54 68 42 73 30 39 30 83 -30 83 -30 39 -42 73 -54 68 -32 9Z";
  return <div className={s.compare}>
    <div>
      <h3>Compara dos tallas</h3>
      <div className={s.pair}>
        {[a,b].map((row, i) => <label key={i}>
          Talla {i ? "B" : "A"}
          <select value={row.size} aria-label={i ? "Talla B" : "Talla A"}
            onChange={event => (i ? setB : setA)(rows.find(r => r.size === event.target.value)!)}>
            {rows.map(r => <option key={r.size}>{r.size}</option>)}
          </select>
          <span>{row.widthCm} × {row.lengthCm} cm</span>
        </label>)}
      </div>
      <p role="status">{a.size === b.size ? "Las dos tallas tienen las mismas medidas." :
        <>La <strong>{b.size}</strong> tiene {difference(b.widthCm - a.widthCm)} de ancho y {difference(b.lengthCm - a.lengthCm)} de largo que la {a.size}.</>}</p>
    </div>
    <svg viewBox="-78 -23 156 120" aria-hidden="true">
      {[b,a].map((row,i) => <path key={i} d={outline} fill={i ? "none" : "#c0e8fc"}
        stroke={i ? "#286993" : "#0b1830"} strokeWidth="1.6" strokeDasharray={i ? "3 2" : undefined}
        vectorEffect="non-scaling-stroke" strokeLinejoin="round"
        style={{ transform: "scale(" + row.widthCm/60 + "," + row.lengthCm/80 + ")" }} />)}
    </svg>
  </div>;
}
