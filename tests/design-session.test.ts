import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CATALOG } from "../lib/catalog";
import { DEFAULT_DRAFT, activeDraft, readDraft } from "../lib/design-draft";
import { mergeSelection, productChange, shareFingerprint } from "../lib/design-session";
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
