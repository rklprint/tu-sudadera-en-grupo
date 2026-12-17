type Point = [number, number];
type PrintSlot = { x: number; y: number; width: number };
export type NameLine = PrintSlot & { text: string; members: string[] };
const shapeHeight = 320;
const shapes: Record<string, Point[][]> = {
  x: [
    [
      [0, 0],
      [100, 0],
      [180, 105],
      [260, 0],
      [360, 0],
      [232, 160],
      [360, 320],
      [260, 320],
      [180, 215],
      [100, 320],
      [0, 320],
      [128, 160],
    ],
  ],
  number27: [
    [
      [0, 0],
      [160, 0],
      [160, 178],
      [55, 235],
      [55, 265],
      [160, 265],
      [160, 320],
      [0, 320],
      [0, 205],
      [105, 145],
      [105, 55],
      [0, 55],
    ],
    [
      [200, 0],
      [360, 0],
      [360, 65],
      [280, 320],
      [220, 320],
      [300, 55],
      [200, 55],
    ],
  ],
  number10: [
    [
      [35, 0],
      [100, 0],
      [100, 320],
      [35, 320],
      [35, 65],
      [0, 85],
      [0, 25],
    ],
    [
      [150, 0],
      [360, 0],
      [360, 320],
      [150, 320],
    ],
    [
      [210, 60],
      [300, 60],
      [300, 260],
      [210, 260],
    ],
  ],
};
function spansAt(polygons: Point[][], y: number) {
  const intersections: number[] = [];
  for (const polygon of polygons)
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y))
        intersections.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
  intersections.sort((a, b) => a - b);
  return intersections.reduce<Array<[number, number]>>((out, x, i) => {
    if (i % 2 === 0) out.push([x, intersections[i + 1]]);
    return out;
  }, []);
}

// The bundled Geist Mono uses a 600/1000 advance. Reserve 5% for fallback
// fonts. Non-Latin glyphs may use a different font, with an advance up to 1.4 em.
function advance(text: string) {
  let em = 0;
  for (const glyph of text) em += glyph.codePointAt(0)! <= 0x024f || glyph === "’" ? 0.63 : 1.4;
  return em;
}

export function parseNames(input: string): string[] {
  return input.normalize("NFC").split(/[\r\n,;]+/).map(s => s.trim().replace(/\s+/gu, " ")).filter(Boolean);
}

function normalizedSearch(value: string) {
  return value.trim().replace(/\s+/gu, " ").toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");
}

export function matchesName(name: string, query: string) {
  const search = normalizedSearch(query);
  return search !== "" && normalizedSearch(name).includes(search);
}

export function duplicateNames(input: string): string[] {
  const seen = new Map<string, string>();
  const repeated = new Set<string>();
  for (const name of parseNames(input)) {
    const key = normalizedSearch(name);
    if (seen.has(key)) repeated.add(seen.get(key)!);
    else seen.set(key, name);
  }
  return [...repeated];
}

// Static geometry only. Personal lists never enter a shared cache.
const slotCache = new Map<string, PrintSlot[]>();
function printableSlots(style: string, fontSize: number) {
  const key = style + "/" + fontSize;
  const previous = slotCache.get(key);
  if (previous) return previous;
  const polygons = shapes[style];
  const slots: PrintSlot[] = [];
  const corners = [...new Set(polygons.flat().map(point => point[1]))];
  const margin = 4;
  const rows = Math.floor((shapeHeight - 2 * margin) / (fontSize * 1.37));
  const pitch = (shapeHeight - 2 * margin) / rows;
  for (let row = 0; row < rows; row++) {
    const y = margin + (row + 0.5) * pitch + 0.36 * fontSize;
    const top = y - fontSize;
    const bottom = y + 0.28 * fontSize;
    // Intersect the whole row, including both sides of any intervening
    // vertex. Sampling only the endpoints can cross the hole in the zero.
    let spans = spansAt(polygons, top);
    const cuts = corners.filter(h => h > top && h < bottom).flatMap(h => [h - 1e-6, h]);
    for (const h of [...cuts, bottom]) {
      const current = spansAt(polygons, h);
      spans = spans.flatMap(([l, r]) => current.flatMap(([a, b]): [number, number][] => {
        const left = Math.max(l, a);
        const right = Math.min(r, b);
        return right > left ? [[left, right]] : [];
      }));
    }
    for (const [left, right] of spans) {
      const width = right - left - 2 * margin;
      if (width > 0) slots.push({ x: (left + right) / 2, width, y });
    }
  }
  slotCache.set(key, slots);
  return slots;
}

export type NameLayout = {
  lines: NameLine[];
  fontSize: number;
  needsProof: boolean;
  names: string[];
};

// Find a minimum-cost ordered assignment of complete names to rows. A state
// is the number of people already placed. A row can be skipped, or contain
// one or several people. Each new name contributes its preferred vertical
// position; this prevents long lists from pooling at the top of wide digits.
function distribute(
  names: string[], widths: number[], slots: PrintSlot[], fontSize: number,
  divider: number, alternate: boolean,
): NameLine[] | undefined {
  const n = names.length;
  if (alternate && n > slots.length) return;
  const widthsAvailable = slots.reduce((total, row) => total + row.width, 0);
  if (widths.reduce((sum, width) => sum + width, 0) * fontSize > widthsAvailable) return;
  const separator = advance(" · ");
  const choices: Uint16Array[] = [];
  let previous = new Float64Array(n + 1).fill(Infinity);
  previous[0] = 0;
  for (const slot of slots) {
    const next = previous.slice();
    const counts = new Uint16Array(n + 1);
    choices.push(counts);
    const available = slot.width / fontSize;
    const side = slot.x < divider ? 0 : 1;
    const middle = Math.abs(slot.x - divider) <= slot.width / 2;
    const y = slot.y - 0.36 * fontSize;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(previous[i])) continue;
      const wrongSide = !middle && side !== i % 2;
      if (alternate && wrongSide) continue;
      let countWidth = 0;
      let cost = previous[i];
      for (let j = i; j < n; j++) {
        countWidth += widths[j] + (j > i ? separator : 0);
        if (countWidth > available + 1e-9) break;
        const target = (j + 0.5) * shapeHeight / n;
        if (alternate && Math.floor(slot.y * 3 / shapeHeight) !== Math.floor(target * 3 / shapeHeight)) break;
        // Separate names where possible, and spread them across both strokes
        // of a zero when the vertical placement is otherwise equivalent.
        const lateralBias = (j % 4 < 2 ? slot.x : 360 - slot.x) / 360;
        cost += (y - target) ** 2 + lateralBias + (j > i ? 350 : 0) + (wrongSide ? 45 : 0);
        if (cost < next[j + 1]) {
          next[j + 1] = cost;
          counts[j + 1] = j - i + 1;
        }
        if (alternate) break;
      }
    }
    previous = next;
  }
  if (!Number.isFinite(previous[n])) return;
  const lines: NameLine[] = [];
  let end = n;
  for (let row = slots.length - 1; row >= 0 && end; row--) {
    const count = choices[row][end];
    if (!count) continue;
    const members = names.slice(end - count, end);
    lines.push({ ...slots[row], text: members.join(" · "), members });
    end -= count;
  }
  return lines.reverse();
}

export function layoutNames(style: string, input: string): NameLayout {
  const names = parseNames(input);
  if (!Object.hasOwn(shapes, style) || !names.length)
    return { lines: [], fontSize: 12, needsProof: false, names };
  const widths = names.map(advance);
  const divider = style === "number10" ? 125 : 180;
  const smallGroup = names.length >= 2 && names.length <= 16;
  const minimum = 5;
  // Try strict alternation first for small groups. Reserve the general
  // solver for longer names, which may only fit the widest bars.
  let fallback: NameLayout | undefined;
  for (const alternate of smallGroup ? [true, false] : [false]) {
    for (let fontSize = 16; fontSize >= (alternate ? 12 : minimum); fontSize--) {
      const slots = printableSlots(style, fontSize);
      const lines = distribute(names, widths, slots, fontSize, divider, alternate);
      if (!lines) continue;
      const result = { lines, fontSize, needsProof: fontSize < 8, names };
      if (names.length < 5 || alternate) return result;
      // A mathematically possible fit may use only the top and bottom bars.
      // Prefer the largest size that covers every third and both digits.
      const bands = [0, 0, 0];
      let left = 0;
      for (const line of lines) {
        bands[Math.floor(line.y * 3 / shapeHeight)] += line.members.length;
        if (line.x < divider) left += line.members.length;
      }
      const bothDigits = style === "x" || Math.min(left, names.length - left) >= names.length * 0.22;
      if (bothDigits && Math.min(...bands) >= names.length * 0.15) return result;
      fallback ??= result;
    }
  }
  if (fallback) return { ...fallback, needsProof: true };
  // An incomplete list could be mistaken for an approved print. Keep every
  // original entry in the draft and show only the outline pending review.
  return { lines: [], fontSize: minimum, needsProof: true, names };
}

export const EXAMPLE_NAMES = [
  "LUCÍA", "PABLO", "MARTA", "ÁLEX", "HUGO", "NORA", "JULIA", "DANI", "INÉS",
  "ALBA", "MARIO", "SARA", "BRUNO", "NOA", "LEO", "NICO", "DIEGO", "IRIA",
  "ELENA", "AINA", "LUIS", "CARMEN", "JAVI", "PAULA", "LARA", "ROCÍO", "JUAN",
  "IVÁN", "MAR", "RAÚL", "ANA", "GONZALO", "LOLA", "NURIA", "LÍA", "ERIK",
].join("\n");

const examples = new Map<string, NameLayout>();
export function artworkLayout(style: string, input: string) {
  const personal = layoutNames(style, input);
  if (personal.names.length || !Object.hasOwn(shapes, style)) return { ...personal, example: false };
  if (!examples.has(style)) examples.set(style, layoutNames(style, EXAMPLE_NAMES));
  return { ...examples.get(style)!, example: true };
}
export function shapePath(style: string) {
  return (Object.hasOwn(shapes, style) ? shapes[style] : shapes.x)
    .map((p) => `M${p.map((x) => x.join(",")).join("L")}Z`)
    .join("");
}
export function supportsLiveDesign(id: string, file: string) {
  return (
    ["x", "number27", "number10"].includes(id) &&
    file === `/designs/approved/${id}.webp`
  );
}
