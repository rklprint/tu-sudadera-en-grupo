// Primary acceptance journey. Local only. Stop at quote review, never submit anything.
import {createRequire} from "node:module";
import {writeFile,mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({channel:"chrome"});
const dir="outputs/motion", viewport={width:390,height:844};
const base="http://127.0.0.1:"+Number(process.env.QA_PORT||4173);
const page=await browser.newPage({viewport,locale:"es-ES",hasTouch:true,isMobile:true,recordVideo:{dir:dir+"/clips",size:viewport}});
const errors=[];
const m=dir+"/aceptacion";
await mkdir(m,{recursive:true});
page.setDefaultTimeout(7500);
page.on("pageerror",err=>errors.push(err.message));
page.on("response",response=>{if(response.status()>=400)errors.push([response.status(),response.url()])});
const wait=(ms=815)=>page.waitForTimeout(ms);
const shot=async label=>{await wait();await page.screenshot({path:m+"/"+label+".png"})};
const btn=(root,name)=>root.getByRole("button",{name,exact:true});
const step=i=>page.getByRole("list",{name:"Pasos del personalizador"}).getByRole("button").nth(i-1).click();
const draft=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem("tsg.studio.session.v1")).draft);
const text="María José\nIñaki\nLucía\nPablo\nNuria\nÁlex\nMartina\nInés\nPaula\nRaúl\nGael\nAndrés";
const gps="37°53′N 4°46′W";
const dialog=page.getByRole("dialog");
const view=page.getByRole("complementary",{name:"Vista de la prenda"});
try{
  await page.addInitScript(()=>{
    window.events=[];
    new PerformanceObserver(list=>{for(const r of list.getEntries())if(r.interactionId)window.events.push([r.interactionId,r.duration])})
      .observe({type:"event",buffered:true,durationThreshold:16});
  });
  await page.goto(base);
  const hero=page.locator("#inicio");
  await page.locator('#inicio[data-scene="2"]').waitFor();await wait();
  await btn(hero,"Diseño 2 para tu graduación").click();await shot("01-graduacion");
  await hero.getByRole("link",{name:/Probar este diseño/}).click();
  await page.waitForLoadState("networkidle");await view.waitFor();
  await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem("tsg.studio.session.v1"))?.draft?.designStyle==="x");
  assert.equal((await draft()).color,"Granate");
  await step(2);await wait();
  await btn(page,"Número 27").click();
  await page.getByLabel("Nombre sobre el diseño").fill("LUCÍA");
  await page.locator("textarea").fill(text);await shot("02-nombres");
  await btn(page,"Encuentra tu nombre").click();
  await dialog.getByRole("searchbox").fill("ines");
  await dialog.getByText("1 coincidencia").waitFor();await shot("03-buscar");
  await btn(dialog,"Cerrar").click();await wait();
  await btn(view,"Comparar colores").click();await wait();
  await btn(dialog,"B").click();await shot("04-azul");
  await btn(dialog,"A").click();await shot("05-granate");
  await btn(dialog,"Elegir Granate").click();await wait();
  await step(3);await wait();
  await btn(page,"Coordenadas").click();
  await page.getByRole("textbox",{name:"Coordenadas"}).fill(gps);
  await page.getByText("Personalizar la manga").click();
  await page.getByRole("combobox",{name:"Detalle"}).selectOption("spain");await wait();
  await btn(page,"Ver detalle de manga").click();await shot("06-manga");
  await btn(dialog,"Cerrar").click();await wait();
  for(const [side,slug] of [["Delante","07-pecho"],["Espalda","08-espalda"]]){
    await btn(view,side).click();await wait();
    await btn(view,"Ampliar prenda").click();await shot(slug);
    await btn(dialog,"Prenda entera").click();await shot(slug+"-todo");
    await btn(dialog,"Cerrar").click();await wait();
  }
  await step(4);await wait();
  const amount=page.getByLabel("Cantidad aproximada");
  await amount.fill("35");
  await page.getByText(/910,00\s*€ en total/).first().waitFor();await shot("09-importe");
  await step(5);await wait();
  await btn(page,"Guardar en este navegador").click();await shot("10-guardar");
  const saved=await draft();
  assert.deepEqual([saved.color,saved.designStyle,saved.name,saved.names,saved.sleeveFlag,saved.frontText,saved.quantity],
    ["Granate","number27","LUCÍA",text,"spain",gps,35]);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("tsg.design.v2")).design.names),text);
  const events=await page.evaluate(()=>window.events);
  await page.getByRole("button",{name:/Pedir presupuesto/}).click();
  await page.getByText(/Granate · 35 unidades/).first().waitFor();await shot("11-presupuesto");
  await page.getByRole("link",{name:"Modificar idea"}).click();
  await page.waitForLoadState("networkidle");
  await step(2);await shot("12-regreso");
  assert.equal(await page.locator("textarea").inputValue(),text);
  const now=await draft();
  for(const prop of ["quantity","designStyle","color","productSlug","frontText","frontType","name","names","sleeveFlag","sleeveTechnique","printColor"])
    assert.deepEqual(now[prop],saved[prop],prop);
  assert.deepEqual(errors,[]);
  const result={returned:true,names:12,quantity:35,unit:26,total:910,errors,events,
    slowestMeasuredInteractionMs:events.length?Math.max(...events.map(e=>e[1])):null};
  await writeFile(m+"/resultado.json",JSON.stringify(result,null,2));
  console.log("OK",result.slowestMeasuredInteractionMs);
  const video=page.video();await page.close();await video.saveAs(dir+"/aceptacion.webm");
}catch(e){
  console.log(page.url(),(await page.locator("main").innerText()).slice(0,480));
  await page.screenshot({path:m+"/fallo.png"});throw e;
}finally{await browser.close()}
