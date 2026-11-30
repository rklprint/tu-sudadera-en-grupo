type Point = [number, number];
export type NameLine = { text: string; x: number; y: number; width: number };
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

function printableSlots(polygons: Point[][], fontSize: number) {
  const slots: Omit<NameLine, "text">[] = [];
  for (let y = fontSize + 4; y < 316; y += fontSize * 1.5) {
    const top = spansAt(polygons, y - fontSize);
    const bottom = spansAt(polygons, y + 2);
    for (const a of top) {
      for (const b of bottom) {
        const left = Math.max(a[0], b[0]) + 4;
        const width = Math.min(a[1], b[1]) - left - 4;
        if (width > 0) slots.push({ x: left + width / 2, width, y });
      }
    }
  }
  return slots;
}

function evenlySpacedNames(names: string[], slots: Omit<NameLine, "text">[], fontSize: number) {
  if (names.length > slots.length) return;
  const lines: NameLine[] = [];
  let first = 0;
  for (const [i, name] of names.entries()) {
    const target = (i + 0.5) * slots.length / names.length - 0.5;
    const last = slots.length - (names.length - i);
    const width = [...name].length * fontSize * 0.63;
    let best = -1;
    for (let j = first; j <= last; j++) {
      if (slots[j].width >= width && (best < 0 || Math.abs(j - target) < Math.abs(best - target))) best = j;
    }
    if (best < 0) return;
    lines.push({ text: name, ...slots[best] });
    first = best + 1;
  }
  return lines;
}

export function layoutNames(
  style: string,
  input: string,
): {
  lines: NameLine[];
  fontSize: number;
  needsProof: boolean;
  names: string[];
} {
  const names = input
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);
  const polygons = shapes[style];
  if (!polygons || !names.length)
    return { lines: [], fontSize: 12, needsProof: false, names };
  // Keep each name intact and fully within the shape at both its top and bottom edge.
  for (let fontSize = 16; fontSize >= 5; fontSize--) {
    const slots = printableSlots(polygons, fontSize);
    const spaced = evenlySpacedNames(names, slots, fontSize);
    if (spaced) return { lines: spaced, fontSize, needsProof: fontSize < 8, names };
    const lines: NameLine[] = [];
    let index = 0;
    for (const slot of slots) {
      if (index === names.length) break;
      let line = "";
      while (index < names.length) {
        const next = line ? `${line} · ${names[index]}` : names[index];
        if ([...next].length * fontSize * 0.63 > slot.width) break;
        line = next;
        index++;
      }
      if (line) lines.push({ text: line, ...slot });
    }
    if (index === names.length)
      return { lines, fontSize, needsProof: fontSize < 8, names };
  }
  // Never show a partial list or silently cut a person's name. The entire list remains in the draft.
  return { lines: [], fontSize: 5, needsProof: true, names };
}
export function shapePath(style: string) {
  return (shapes[style] || shapes.x)
    .map((p) => `M${p.map((x) => x.join(",")).join("L")}Z`)
    .join("");
}
export function supportsLiveDesign(id: string, file: string) {
  return (
    ["x", "number27", "number10"].includes(id) &&
    file === `/designs/approved/${id}.webp`
  );
}
