import assert from "node:assert/strict";
import test from "node:test";
import {
  artworkLayout, duplicateNames, EXAMPLE_NAMES, layoutNames, matchesName,
  parseNames, shapePath, supportsLiveDesign,
} from "../lib/name-layout";

const templates = ["x", "number10", "number27"];
const demo = parseNames(EXAMPLE_NAMES);

// Independently trace the drawing sent to SVG, including the empty core of 0.
function printArea(style: string) {
  const polygons = shapePath(style).split("Z").filter(Boolean).map(path =>
    path.slice(1).split("L").map(vertex => vertex.split(",").map(Number)));
  return (x: number, y: number) => {
    let inside = false;
    for (const polygon of polygons) {
      for (let i = 0; i < polygon.length; i++) {
        const [ax, ay] = polygon[i];
        const [bx, by] = polygon[(i + 1) % polygon.length];
        if ((ay > y) !== (by > y) && ax + (y - ay) * (bx - ax) / (by - ay) > x) inside = !inside;
      }
    }
    return inside;
  };
}

for (const style of templates) {
  test(`${style} displays samples only until the first real entry, including after clearing the list`, () => {
    const empty = layoutNames(style, "  , \r\n");
    assert.deepEqual(empty.names, []);
    assert.deepEqual(empty.lines, []);
    const initial = artworkLayout(style, "");
    assert.ok(initial.example && !initial.needsProof);
    assert.deepEqual(initial.lines.flatMap(row => row.members), demo);
    assert.equal(new Set(initial.names).size, demo.length);
    const user = artworkLayout(style, "Ángela\nÁngela");
    assert.equal(user.example, false);
    assert.deepEqual(user.lines.flatMap(row => row.members), ["Ángela", "Ángela"]);
    assert.deepEqual(artworkLayout(style, "  \n"), initial);
  });

  test(`${style} keeps full lists in order and inside the strokes, from 1 to 100 people`, () => {
    const inside = printArea(style);
    for (const count of [1, 5, 12, 25, 31, 50, 75, 100]) {
      const roster = Array.from({ length: count }, (_, i) => demo[i % demo.length]);
      const { lines, fontSize, needsProof } = layoutNames(style, roster.join("\n"));
      assert.deepEqual(lines.flatMap(row => row.members), roster);
      assert.equal(needsProof, fontSize < 8);
      const density = [0, 0, 0];
      for (const { text, members, x, y, width } of lines) {
        assert.equal(text, members.join(" · "));
        const half = [...text].length * 0.6 * fontSize / 2;
        assert.ok(2 * half <= width);
        density[Math.floor(y * 3 / 320)] += members.length;
        for (const dy of [-1, -0.75, -0.25, 0, 0.28]) {
          for (const dx of [-half, -half / 2, 0, half / 2, half]) {
            assert.ok(inside(x + dx, y + dy * fontSize), `${style}, ${count}, ${text}`);
          }
        }
      }
      if (count >= 5) assert.ok(Math.min(...density) >= 0.15 * count);
      assert.equal(new Set(lines.map(row => [row.x, row.y].join())).size, lines.length);
    }
  });

  test(`${style} keeps the whole original list when any individual name cannot fit`, () => {
    const roster = ["Ágata", "W".repeat(160), "Sergio"];
    const result = artworkLayout(style, roster.join("\r\n"));
    assert.equal(result.example, false);
    assert.equal(result.needsProof, true);
    assert.deepEqual(result.names, roster);
    assert.deepEqual(result.lines, []);
  });
}

test("compound names, punctuation, duplicates, Unicode normalization and partial search", () => {
  const input = "  Mari\u0301a  José  \r\n LUCÍA, Lucía, lucia;  Jean-Luc\nO’Neil\n Ana · Sol";
  const names = ["María José", "LUCÍA", "Lucía", "lucia", "Jean-Luc", "O’Neil", "Ana · Sol"];
  assert.deepEqual(parseNames(input), names);
  assert.deepEqual(duplicateNames(input), ["LUCÍA"]);
  assert.deepEqual(names.filter(n => matchesName(n, "  LUCI ")), ["LUCÍA", "Lucía", "lucia"]);
  assert.ok(matchesName(names[0], "ria jose"));
  assert.equal(matchesName("Luis", ""), false);
  for (const style of templates) {
    const { lines } = layoutNames(style, input);
    assert.deepEqual(lines.flatMap(row => row.members), names);
  }
});

test("custom illustrations and managed replacements never receive demo people", () => {
  for (const key of ["colegas", "constructor", "toString"]) {
    assert.deepEqual(artworkLayout(key, "").lines, []);
    assert.equal(supportsLiveDesign(key, `/designs/approved/${key}.webp`), false);
  }
  for (const key of templates) {
    assert.equal(supportsLiveDesign(key, `/designs/approved/${key}.webp`), true);
    assert.equal(supportsLiveDesign(key, "/designs/custom/new.webp"), false);
  }
});
