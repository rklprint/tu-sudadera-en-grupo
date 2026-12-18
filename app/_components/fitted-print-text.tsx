import { useLayoutEffect, useRef } from "react";

/** Keep the full inscription inside its print area, including unusually wide glyphs. */
export function FittedPrintText({
  text, x, y, fontSize, maxWidth, fill,
}: {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  maxWidth: number;
  fill: string;
}) {
  const ref = useRef<SVGTextElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    // The sample names and years fit even at one em per Latin character.
    // Avoid forcing layout for every small SVG on the initial storefront.
    if (/^[A-Za-zÀ-ÿ0-9 ]+$/.test(text) && text.length * fontSize * 1.1 <= maxWidth) {
      node.style.removeProperty("font-size");
      return;
    }
    node.style.fontSize = `${fontSize}px`;
    const width = node.getComputedTextLength();
    if (width > maxWidth)
      node.style.fontSize = `${fontSize * maxWidth / width}px`;
  }, [text, fontSize, maxWidth]);
  return (
    <text ref={ref} x={x} y={y} textAnchor="middle" dominantBaseline="central"
      fontFamily="Arial, sans-serif" fontSize={fontSize} fontWeight="800" fill={fill}>
      {text}
    </text>
  );
}
