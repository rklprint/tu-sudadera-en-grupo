import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_DRAFT, DRAFT_LIFETIME, draftFromQuery, readDraft, storedDraft, productForDraft, selectionForDraft } from '../lib/design-draft';
import { DEFAULT_CATALOG } from '../lib/catalog';
import { pricingForSelection } from '../lib/commercial';
import { layoutNames } from '../lib/name-layout';
import { parseConsultation } from '../lib/consultations';

test('saved designs expire at 30 days and cannot restore malformed or future data',()=>{
  const now=1800000000000,serialize=(savedAt:number,design:unknown=DEFAULT_DRAFT)=>JSON.stringify({savedAt,design});
  assert.deepEqual(storedDraft(serialize(now-100),now),DEFAULT_DRAFT);
  assert.equal(storedDraft(serialize(now-DRAFT_LIFETIME),now),null);
  assert.equal(storedDraft(serialize(now+1),now),null);
  assert.equal(storedDraft('{broken',now),null);
  assert.equal(storedDraft(serialize(now,{version:1}),now),null);
});
test('old campaign links keep product, name, front text, quantity and fixed reference artwork',()=>{
  const d=draftFromQuery(new URLSearchParams({productSlug:'camiseta-personalizada',productCategory:'tshirt',designStyle:'number27',designFields:JSON.stringify({name:'LAURA'}),quantity:'25',frontText:'CLASE A',frontType:'name'}));
  assert.equal(d.productSlug,'camiseta-personalizada');assert.equal(d.name,'LAURA');assert.equal(d.frontText,'CLASE A');assert.equal(d.quantity,25);assert.equal(d.rendering,'reference');
  assert.equal(draftFromQuery(new URLSearchParams()).productSlug,DEFAULT_DRAFT.productSlug);
});
test('changing a product preserves the draft and uses the matching color pair only',()=>{
  const original={...DEFAULT_DRAFT,color:'Verde oliva',name:'ANA',names:'Ana\nLuis',frontLogo:'',quantity:40};
  const shirt={...original,productSlug:'camiseta-personalizada'};
  const product=productForDraft(shirt)!;
  assert.equal(shirt.name,'ANA');assert.equal(shirt.names,original.names);assert.equal(shirt.quantity,40);
  const color=product.colors.find(c=>c.name===shirt.color)!;
  assert.equal(color.frontImage, '/products/v2/2000/verde-oliva/front-2000.webp');
  assert.equal(color.backImage, '/products/v2/2000/verde-oliva/back-2000.webp');
  assert.equal(productForDraft({...original,productSlug:'missing'}),undefined);
});
test('calculator links keep the chosen product, quantity and color when saved and restored', () => {
  for (const product of DEFAULT_CATALOG) {
    for (const quantity of [1, 4, 25, 99, 100, 250, 10000]) {
      const query = new URLSearchParams({ productSlug: product.slug, quantity: String(quantity), color: 'Verde oliva' });
      const draft = draftFromQuery(query);
      assert.equal(productForDraft(draft)?.slug, product.slug);
      assert.equal(draft.quantity, quantity);
      assert.equal(draft.color, 'Verde oliva');
      assert.deepEqual(storedDraft(JSON.stringify({ savedAt: Date.now(), design: draft })), draft);
      if (quantity < 5 || quantity >= 100) {
        assert.equal(pricingForSelection(product, quantity, selectionForDraft(draft, product)).quotedUnitPriceCents, null);
      }
    }
  }
});
test('all group price boundaries are preserved, unknown and 1–4 / 100+ remain a consultation',()=>{
  for(const p of DEFAULT_CATALOG)for(const quantity of [1,4,5,10,11,20,21,30,31,40,41,50,51,75,76,99,100,250]){
    const d={...DEFAULT_DRAFT,productSlug:p.slug,quantity};
    const tier=p.priceTiers.find(t=>quantity>=t.min && (t.max===null||quantity<=t.max));
    assert.equal(pricingForSelection(p,quantity,selectionForDraft(d,p)).quotedUnitPriceCents,tier?.unitPriceCents??null,`${p.slug}/${quantity}`);
  }
  assert.equal(readDraft({...DEFAULT_DRAFT,quantity:null})?.quantity,null);
  assert.equal(readDraft({...DEFAULT_DRAFT,quantity:2.5}),null);
});
test('names are preserved without cutting the list when space runs out',()=>{
  for(const style of ['x','number27','number10'])for(const count of [3,30,80,200]){
    const names=Array.from({length:count},(_,i)=>`PERSONA${i}`),layout=layoutNames(style,names.join('\n'));
    assert.deepEqual(layout.names,names);
    if(layout.lines.length){assert.deepEqual(layout.lines.flatMap(line=>line.text.split(' · ')),names);for(const line of layout.lines)assert.ok([...line.text].length*layout.fontSize*.63<=line.width);}
    else assert.equal(layout.needsProof,true);
  }
  const long=layoutNames('x','Un nombre extraordinariamente largo que no debe perderse');assert.equal(long.names.length,1);
});

test('a small group is distributed across the height of each live design', () => {
  for (const style of ['x', 'number27', 'number10']) {
    const { lines, fontSize } = layoutNames(style, 'Ana\nLuis\nEva');
    assert.deepEqual(lines.map(line => line.text), ['Ana', 'Luis', 'Eva']);
    assert.equal(fontSize, 16);
    assert.ok(lines[0].y < 110);
    assert.ok(lines[2].y > 210);
  }
});

test('the twelve-name promotion fills both digits at every height and all four arms of the X', () => {
  const names = ['ANA','MARCOS','MARTA','LEO','ALBA','HUGO','LUCÍA','BRUNO','INÉS','PABLO','NORA','DANI'];
  for (const style of ['number27', 'number10', 'x']) {
    const { lines, fontSize, needsProof } = layoutNames(style, names.join('\n'));
    assert.deepEqual(lines.map(line => line.text), names);
    assert.equal(new Set(lines.map(line => line.x + '/' + line.y)).size, names.length);
    assert.ok(fontSize >= 14 && !needsProof);
    assert.ok(lines.every(line => [...line.text].length * fontSize * .63 <= line.width));
    const divider = style === 'number10' ? 125 : 180;
    for (const band of [0, 1, 2]) {
      const rowGroup = lines.filter(line => Math.floor(line.y * 3 / 320) === band);
      assert.equal(rowGroup.length, 4);
      if (style === 'x' && band === 1) {
        assert.ok(rowGroup.some(line => line.x === divider));
      } else {
        assert.equal(rowGroup.filter(line => line.x < divider).length, 2);
        assert.equal(rowGroup.filter(line => line.x > divider).length, 2);
      }
    }
  }
});
test('a consultation needs one valid contact but neither a design nor quantity',()=>{
  const base={name:'Ana',email:'ana@example.invalid',privacyAccepted:true,requestKey:crypto.randomUUID(),quantity:null};
  const c=parseConsultation(base);assert.equal(c.design,null);assert.equal(c.quantity,null);assert.equal(c.phone,'');
  assert.equal(parseConsultation({...base,email:'',phone:'+34 600 000 000'}).email,'');
  assert.throws(()=>parseConsultation({...base,email:''}),/email o un teléfono/);
  assert.throws(()=>parseConsultation({...base,email:'mal'}),/email/);
  assert.throws(()=>parseConsultation({...base,privacyAccepted:false}),/tratamiento/);
  assert.throws(()=>parseConsultation({...base,desiredDate:'2027-02-31'}),/fecha/);
});
test('untrusted SVG and oversized images cannot enter a versioned draft',()=>{
  assert.equal(readDraft({...DEFAULT_DRAFT,frontLogo:'data:image/svg+xml;base64,PHN2Zz4='}),null);
  assert.equal(readDraft({...DEFAULT_DRAFT,frontLogo:'https://example.com/logo.png'}),null);
  assert.equal(readDraft({...DEFAULT_DRAFT,names:'X'.repeat(6001)}),null);
});
