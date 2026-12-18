import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CATALOG } from "../lib/catalog";
import { DEFAULT_DRAFT, activeDraft, readDraft } from "../lib/design-draft";
import {
  editorDraft, hasPersonalDesign, mergeSelection, productChange, restoreOriginalDesign, shareFingerprint, updateSession,
} from "../lib/design-session";
import { nextPrice } from "../lib/next-price";
import { sanitizedProperties, publicPage } from "../lib/analytics";

const [hoodie, shirt] = DEFAULT_CATALOG;
const draft = { ...DEFAULT_DRAFT, names: "Ángel\nMaría José\nÁngel", frontText: "Promoción", quantity: 31,
  sleeveFlag: "spain" as const, color: "Granate" };

test("inspiration and model links change only their choices, including pending quantities", () => {
  for (const quantity of [null, 31, 10000]) {
    const source = { ...draft, quantity };
    const next = mergeSelection(source,new URLSearchParams("productSlug=camiseta-personalizada&designStyle=number10&step=espalda"));
    assert.deepEqual(next, { ...source, productSlug: shirt.slug, designStyle:"number10" });
    assert.equal(mergeSelection(next, new URLSearchParams("color=Negro")).quantity, quantity);
    assert.equal(mergeSelection(next, new URLSearchParams("quantity=20000")).quantity, quantity);
  }
  assert.equal(mergeSelection(draft, new URLSearchParams("quantity=pending")).quantity, null);
  assert.equal(mergeSelection(draft, new URLSearchParams("utm_source=instagram")).names, draft.names);
});

test("incompatible variants and removed extras cannot silently erase custom work", () => {
  assert.deepEqual(productChange(draft,shirt), {productSlug:shirt.slug});
  assert.equal(productChange(draft,{ ...shirt, colors: [] }), null);
  assert.equal(productChange(draft,{ ...shirt, extras: [] }), null);
  assert.equal(productChange(draft,{ ...shirt, designs: [] }), null);
  assert.equal(productChange(draft,{ ...shirt, active:false }),null);
});

test("campaign choices distinguish a suggested ink or quantity from personal artwork", () => {
  assert.equal(hasPersonalDesign(null, false), false);
  assert.equal(hasPersonalDesign({ ...DEFAULT_DRAFT, color: "Azul cielo", printColor: "#17191d", quantity: 35 }, false), false);
  assert.equal(hasPersonalDesign(DEFAULT_DRAFT, true), true);
  for (const change of [
    { year: "2029" }, { rendering: "reference" as const }, { names: "A\nB" }, { name: "Iria" },
    { frontLogo: "data:image/png;base64,AAAA" }, { frontText: "" }, { frontTechnique: "embroidery" as const },
    { frontTexts: { coordinates: DEFAULT_DRAFT.frontText, name: "Lía" } }, { sleeveFlag: "spain" as const },
  ]) assert.equal(hasPersonalDesign({ ...DEFAULT_DRAFT, ...change }, false), true);
});

test("trying a campaign copy preserves the full original, explicit white ink and pending quantity, even without storage", () => {
  const keys = ["window", "sessionStorage", "history"] as const;
  const descriptors = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
  const data = new Map<string, string>();
  const nav = { state: {}, replaceState(value: object) { this.state = value; } };
  const demo = new URLSearchParams({ escena: "1", ejemplo: "1", designStyle: "x", color: "Rosa",
    printColor: "#17191d", frontType: "coordinates", frontText: "40°N" });
  try {
    Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
    Object.defineProperty(globalThis, "history", { value: nav, configurable: true });
    for (const blocked of [false, true]) {
      Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get() {
        if (blocked) throw Error("Storage blocked");
        return { getItem: (key: string) => data.get(key), removeItem: (key: string) => data.delete(key),
          setItem: (key: string, value: string) => data.set(key, value) };
      } });
      nav.state = {};
      const source = updateSession({ ...draft, frontType: "logo", frontText: "", frontLogo: "data:image/png;base64,AAAA",
        frontTexts: { coordinates: "41°N", name: "Iria" }, quantity: null, printColor: "#ffffff" });
      const copy = editorDraft(demo);
      assert.equal(copy.quantity, null);
      assert.equal(copy.name + copy.names + copy.frontLogo, "");
      assert.equal(copy.printColor, "#17191d");
      assert.equal(copy.frontText, "40°N");
      assert.equal(copy.designStyle, "x");
      assert.equal(copy.sleeveFlag, "none");
      if (!blocked) {
        const existing = JSON.parse(data.get("tsg.studio.original.v1")!);
        assert.deepEqual(existing.draft, source);
        assert.equal(existing.inkChosen, true);
        assert.equal(existing.quantityChosen, true);
      }
      updateSession({ color: "Negro" });
      assert.equal(editorDraft(demo).color, "Negro"); // Browser Back does not apply the scene twice.
      nav.state = {};
      editorDraft(demo);
      assert.deepEqual(restoreOriginalDesign(), source);
      assert.equal(restoreOriginalDesign(), null);
      assert.equal(data.has("tsg.studio.original.v1"), false);
      nav.state = {};
      const suggestion = new URLSearchParams(demo);
      suggestion.delete("ejemplo");
      const next = editorDraft(suggestion);
      assert.equal(next.printColor, "#ffffff");
      assert.equal(next.frontType, "logo");
      assert.equal(next.frontLogo, source.frontLogo);
      assert.deepEqual(next.frontTexts, source.frontTexts);
    }
  } finally {
    keys.forEach((key, index) => {
      const previous = descriptors[index];
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
});

test("a private URL is bound to the exact active design, not discarded files", async () => {
  const logo = "data:image/png;base64,AAAA";
  const hash = await shareFingerprint(draft);
  assert.equal(await shareFingerprint({ ...draft, frontLogo: logo }),hash);
  for (const change of [{ frontType: "logo" as const, frontLogo:logo }, { names:"Eva" },{quantity:32},{color:"Negro"}]) {
    assert.notEqual(await shareFingerprint({ ...draft, ...change }),hash);
  }
  const clean = activeDraft({...draft,designStyle:"colegas",frontLogo:logo,sleeveDetail:"oculto"});
  assert.ok(!clean.frontTexts && !clean.names && !clean.frontLogo && !clean.sleeveDetail);
  assert.equal(readDraft(clean)?.quantity, 31);
});

test("next price uses integer cents and the same finishing charges on both sides", () => {
  assert.deepEqual(nextPrice(hoodie,30,DEFAULT_DRAFT), {next:31,newUnit:2500,difference:500});
  assert.deepEqual(nextPrice(hoodie,30,draft), {next:31,newUnit:2600,difference:400});
  assert.deepEqual(nextPrice(shirt,30,DEFAULT_DRAFT), {next:31,newUnit:950,difference:3550});
  assert.ok(nextPrice(hoodie,25,DEFAULT_DRAFT)!.difference < 0);
  for (const n of [1,4,99,100,10000]) assert.equal(nextPrice(hoodie,n,draft),null);
  assert.equal(nextPrice(hoodie,30,{ ...draft, frontTechnique:"embroidery", frontType:"logo" }),null);
  assert.equal(nextPrice({ ...shirt,quoteOnly:true },30,draft),null);
});

test("prices are attributable while free text, URLs, names and assets remain excluded", () => {
  assert.equal(publicPage("/precios"),"precios");
  assert.deepEqual(sanitizedProperties({page:"precios", design_style:"number27", url:"/d/secret", frontLogo:"data:",names:draft.names, phone:"000", text:"private"}),
    {page:"precios",design_style:"number27"});
  assert.deepEqual(sanitizedProperties({design_style:"Eva"}),{});
});
