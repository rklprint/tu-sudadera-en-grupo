// Browser checks run only against loopback with synthetic designs. Never follow a contact link.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:https";
import { createRequire } from "node:module";
import { join } from "node:path";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
const dir = "outputs/motion";
const result = [];
const port = Number(process.env.QA_PORT || 4173);
const tls = createServer({
  key: await readFile(join(process.env.QA_TLS_DIR,"key.pem")),
  cert: await readFile(join(process.env.QA_TLS_DIR,"cert.pem")),
}, (incoming, outgoing) => {
  const req = request({ hostname:"127.0.0.1", port, path:incoming.url, method:incoming.method,
    headers: {...incoming.headers,"x-forwarded-proto":"https","x-forwarded-host":incoming.headers.host,
      "x-forwarded-port":String(tls.address().port)} }, res => { outgoing.writeHead(res.statusCode,res.headers); res.pipe(outgoing); });
  req.on("error", () => { outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(req);
});
await new Promise((ok,fail) => tls.once("error",fail).listen(0,"127.0.0.1",ok));
tls.unref();
const base = "https://127.0.0.1:" + tls.address().port;
const step = (page,index) => page.getByRole("list",{name:"Pasos del personalizador"}).getByRole("button").nth(index - 1);
const button = (root,name) => root.getByRole("button",{name,exact:true});
const pause = ms => new Promise(ok => setTimeout(ok,ms));
const output = dir + "/despues/";
const shots = dir + "/antes/";
await mkdir(output,{ recursive:true });
await mkdir(shots,{ recursive:true });
const read = page => page.evaluate(() => JSON.parse(sessionStorage.getItem("tsg.studio.session.v1")).draft);
const ready = page => page.waitForLoadState("networkidle");
const screenshot = async (target,file) => {
  await pause(450);
  await target.screenshot({path:file, animations:"disabled"});
};
async function before(browser) {
  for (const width of [390,1440]) {
    const page = await browser.newPage({ viewport: {width,height:width===390?844:900}, locale:"es-ES" });
    for (const route of ["","personalizador","disenos"]) {
      await page.goto("http://127.0.0.1:4237/"+route);
      await ready(page);
      await screenshot(page,shots+"chromium-"+width+"-"+(route || "portada")+".png");
      if (!route) await screenshot(page.locator("#precios"),shots+"chromium-"+width+"-precios.png");
    }
    await page.close();
  }
}
async function checkAxe(page, title, audit) {
  if (!process.env.QA_TOOLS) return;
  await page.addScriptTag({content:await readFile(join(process.env.QA_TOOLS,"axe-core/axe.min.js"),"utf8")});
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]},
  })).violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(" "))]));
  audit[title]=violations;
}
async function journey(browser, engine) {
  const record = engine === "chromium" && process.env.QA_VIDEO === "1";
  const viewport = {width:390,height:844};
  const page = await browser.newPage({ viewport, locale:"es-ES", ignoreHTTPSErrors:true, hasTouch:true,
    ...(record ? { recordVideo:{dir:dir+"/clips",size:viewport} } : {}) });
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  page.setDefaultTimeout(7500);
  const audit = {};
  const wait = () => pause(record ? 680 : 90);
  const scroll = async target => {
    await target.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"})); await wait();
  };
  await page.goto(base+"/instagram");
  await ready(page);
  await page.getByRole("link",{name:/Probar colores/}).click();
  await page.waitForURL(/utm_source=instagram#inicio/);
  await ready(page);
  const hero = page.locator("#inicio");
  await button(hero,"Granate").click(); await wait();
  await button(hero,"Girar para ver el pecho").click(); await wait();
  await button(hero,"Azul marino").click(); await wait();
  await hero.getByRole("link",{name:/Calcular precio/}).click();
  const amount = page.locator("#group-price-quantity");
  await amount.fill("30");
  await page.getByText(/Ahorráis 5\s*€ en el total/).waitFor(); await wait();
  await button(page,"Sumar una unidad").click();
  await page.locator("#precios").getByText(/775\s*€ en total/).waitFor();
  await wait();
  const story = page.locator("#como-funciona");
  await scroll(story);
  for (const i of [1,2,3,4]) {
    await story.getByRole("button",{name:new RegExp("^Escena "+i)}).click();
    await page.waitForFunction(i=>document.querySelector("#como-funciona").dataset.step === String(i),i);
    if(i===3) assert.equal(await story.getByRole("spinbutton").inputValue(),"31");
    await wait();
    if (engine==="chromium") await screenshot(page,output+"historia-"+i+".png");
  }
  await story.getByRole("link",{name:/Saltar historia/}).click();
  const gallery = page.getByRole("region",{name:"Inspiración para el grupo"});
  await scroll(gallery);
  await gallery.locator(".product-preview-photo img").first().evaluate(img => img.decode());
  await button(gallery,"Diseño siguiente").click();
  await button(gallery,"Número 10").evaluate(el=>el.focus());
  await page.waitForFunction(()=>document.querySelector('[aria-label="Número 10"]')?.getAttribute("aria-pressed")==="true");
  await wait();
  const track = gallery.getByRole("group",{name:/Diseños. Usa/});
  await track.press("ArrowLeft");
  await gallery.getByRole("heading",{name:"Número 27"}).waitFor();
  await wait();
  await button(gallery,"Peñas y fiestas").click();
  await gallery.getByRole("heading",{name:"Los colegas del pueblo"}).waitFor();
  await wait();
  await button(gallery,"Promociones").click();
  await button(gallery,"Número 27").click();
  await gallery.getByRole("heading",{name:"Número 27"}).waitFor();
  await wait();
  await button(gallery,"Ver delante").click(); await wait();
  await button(gallery,"Ver espalda").click(); await wait();
  await button(gallery,"Ampliar la prenda").click(); await wait();
  const enlarged = page.getByRole("dialog",{name:"Vista ampliada de la galería"});
  await enlarged.locator(".product-preview-photo img").last().evaluate(img=>img.decode());
  await button(enlarged,"Cerrar").click();
  await enlarged.waitFor({state:"hidden"});
  const cta = gallery.getByRole("link",{name:/Quiero este diseño/});
  assert.equal(new URL(await cta.getAttribute("href"),base).searchParams.get("quantity"),"31");
  await cta.click(); await ready(page);
  const names = "Lucía\nMaría José\nAndrés\nPablo\nInés\nNora\nLola\nDiego\nHugo\nEva\nBruno\nLuis";
  await page.getByLabel("Nombre sobre el diseño").fill("LUCÍA");
  await page.locator("textarea").fill(names);
  await wait();
  const preview = page.getByRole("complementary",{name:"Vista de la prenda"});
  await button(page,"Encuentra tu nombre").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("maria");
  await dialog.getByRole("status").filter({hasText:"1 coincidencia"}).waitFor(); await wait();
  await button(dialog,"Cerrar").click();
  await button(preview,"Comparar colores").click();
  await button(dialog,"B").click(); await wait();
  await button(dialog,"Elegir Granate").click(); await wait();
  await step(page,3).click();
  await button(page,"Nombre / texto").click();
  await page.getByLabel("Texto del pecho").fill("CLASE 27");
  await page.getByText("Personalizar la manga").click();
  await page.getByRole("combobox",{name:"Detalle"}).selectOption("spain"); await wait();
  await step(page,4).click();
  const quantity = page.getByLabel("Cantidad aproximada");
  await quantity.click();
  await quantity.press("ControlOrMeta+a");
  await quantity.pressSequentially("35", {delay:80});
  assert.equal(await quantity.inputValue(),"35");
  await page.getByText(/910,00\s*€ en total/).first().waitFor();
  await wait();
  await step(page,5).click(); await wait();
  await button(preview,"Ampliar prenda").click(); await wait();
  await button(dialog,"Cerrar").click();
  await page.getByRole("button",{name:"Guardar en este navegador"}).click();
  await page.getByRole("button",{name:/Pedir presupuesto/}).click(); await ready(page);
  await page.getByText(/Granate · 35 unidades/).first().waitFor();
  await page.getByRole("link",{name:"Modificar idea"}).click(); await ready(page);
  const d = await read(page);
  assert.deepEqual([d.quantity,d.color,d.names,d.frontText,d.sleeveFlag,d.designStyle],[35,"Granate",names,"CLASE 27","spain","number27"]);
  assert.doesNotMatch(page.url(),/Andrés|Lucía|CLASE|data:/);
  await step(page,2).click(); await wait();
  assert.equal(await page.locator("textarea").inputValue(),names);
  for (const selector of ['main input[type=number]', '[aria-label="Pasos del personalizador"]', '#group-price-quantity']) {
    await page.goBack();
    await page.waitForTimeout(500);
    assert.equal((await read(page)).quantity, 35);
    await page.locator(selector).first().waitFor();
  }
  await page.waitForURL(/#inspiracion/);
  assert.equal(await amount.inputValue(),"35");
  assert.equal((await read(page)).color,"Granate");
  await scroll(gallery);
  assert.deepEqual(errors,[]);
  const video = page.video();
  await page.close();
  if (record) await video.saveAs(dir+"/recorrido.webm");
  const check = await browser.newPage({ viewport, locale:"es-ES", ignoreHTTPSErrors:true });
  check.setDefaultTimeout(7000);
  await check.goto(base); await ready(check);
  const section = check.locator("#inspiracion");
  await scroll(section);
  await screenshot(section,output+engine+"-galeria-390.png");
  const sizes = check.locator("#tallas");
  await sizes.locator("summary").first().click(); await scroll(sizes);
  const guide = sizes.locator("details[open]");
  await guide.getByText(/5 cm más de ancho y 3 cm más de largo/).waitFor();
  await guide.getByLabel("Talla B").selectOption("XL");
  await guide.getByText(/10 cm más de ancho y 5 cm más de largo/).waitFor();
  await screenshot(sizes,output+engine+"-tallas-390.png");
  await checkAxe(check,"inicio y tallas",audit);
  await check.setViewportSize({width:1440,height:900});
  await scroll(section);
  await screenshot(section,output+engine+"-galeria-1440.png");
  await check.goto(base+"/personalizador"); await ready(check);
  await checkAxe(check,"editor",audit);
  await step(check,4).click();
  await check.getByLabel("Todavía no sabemos cuántos somos").check();
  await check.getByRole("link",{name:/Volver al inicio/}).click(); await ready(check);
  assert.equal(await check.locator("#group-price-quantity").inputValue(),"");
  await check.getByRole("link",{name:/Quiero este diseño/}).click(); await ready(check);
  assert.equal((await read(check)).quantity,null);
  await check.close();
  const denied = await browser.newPage({ viewport, ignoreHTTPSErrors:true });
  denied.setDefaultTimeout(6500);
  await denied.addInitScript(()=>{for(const key of ["sessionStorage","localStorage"]) Object.defineProperty(window,key,{get(){throw new DOMException("Test","SecurityError");}});});
  await denied.goto(base); await ready(denied);
  await denied.locator("#group-price-quantity").fill("31");
  await denied.getByRole("link",{name:/Quiero este diseño/}).click(); await ready(denied);
  await denied.locator("textarea").fill("Ana\nIñaki");
  await step(denied,5).click();
  await denied.getByRole("button",{name:/Pedir presupuesto/}).click(); await ready(denied);
  await denied.getByText(/31 unidades/).first().waitFor();
  await denied.getByRole("link",{name:"Modificar idea"}).click(); await ready(denied);
  await step(denied,2).click();
  assert.equal(await denied.locator("textarea").inputValue(),"Ana\nIñaki");
  await denied.close();
  result.push({engine,journey:true,pending:true,storageBlocked:true,back:true,axe:audit});
  await writeFile(dir+"/recorrido.json",JSON.stringify(result,null,2));
}
try {
  for (const [engine,type] of Object.entries({chromium,webkit})) {
    const browser = await type.launch(engine === "chromium" && process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
    try {
      if (engine === "chromium" && process.env.QA_BEFORE === "1") await before(browser);
      await journey(browser,engine);
      console.log(engine, "OK");
    } catch (error) {
      const current = browser.contexts().at(-1)?.pages().at(-1);
      if (current) { console.log(current.url(),await current.locator("h1").allTextContents()); await current.screenshot({path:dir+"/revision.png"}); }
      throw error;
    } finally { await browser.close(); }
  }
} finally { tls.close(); }
