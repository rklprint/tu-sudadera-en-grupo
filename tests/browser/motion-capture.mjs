// Real-time passive observation. No input, motion emulation or animation clock changes.
import {createRequire} from "node:module";
import {mkdir, writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const base="http://127.0.0.1:"+Number(process.env.QA_PORT||4173);
const dir="outputs/motion", after=dir+"/despues/",gallery=dir+"/escenas/";
for(const path of [after,gallery,dir+"/clips"])await mkdir(path,{recursive:true});
const browser=await chromium.launch({channel:"chrome"});
const observations=[];
const scenes=["azul-marino","granate","azul-cielo","verde-botella","negro","rosa","verde-oliva"];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function observe([width,height],video){
  const viewport={width,height};
  const page=await browser.newPage({viewport,locale:"es-ES",isMobile:width<600,hasTouch:width<800,
    ...(video?{recordVideo:{dir:dir+"/clips",size:viewport}}:{})});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text().slice(0,200))});
  page.on("response",response=>{if(response.status()>=400)errors.push([response.status(),response.url()])});
  await page.addInitScript(()=>{
    const list=[],frames=[];
    const stats=window.tsgQA={list,frames,cls:0};
    new PerformanceObserver(e=>{for(const r of e.getEntries())if(!r.hadRecentInput)stats.cls+=r.value}).observe({type:"layout-shift",buffered:true});
    new PerformanceObserver(e=>{stats.lcp=e.getEntries().at(-1)?.startTime}).observe({type:"largest-contentful-paint",buffered:true});
    let last;
    function tick(time){
      const section=document.getElementById("inicio"),scene=Number(section?.dataset.scene);
      if(scene){
        if(last)frames.push(time-last);
        last=time;
        const el=section.querySelector('[data-mode="intro"] [data-color],[data-mode="current"] [data-color]');
        const link=section.querySelector('a[href^="/personalizador"]:not([aria-label])');
        const rect=link?.getBoundingClientRect();
        if(el&&rect&&scene!==list.at(-1)?.scene)list.push({time:Math.round(time),scene,
          colour:el.dataset.color,face:el.dataset.side,design:el.dataset.design,
          phrase:section.querySelector("h1 em > span:last-of-type")?.textContent,
          link:link.getAttribute("href"),buttonY:Math.round(rect.top),loaded:el.querySelector("img")?.naturalWidth});
      }
      if(time<23300)requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  const start=Date.now();
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await page.locator("#inicio").waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const time of [0,2,5,8,12,16,20]){
    await wait(Math.max(0,start+1000*time-Date.now()));
    await page.screenshot({path:gallery+width+"-"+time+"s.png"});
    if(!time&&video){
      await wait(825);
      await page.screenshot({path:after+width+"-inicio.png"});
    }
  }
  await wait(Math.max(0,start+23200-Date.now()));
  const result=await page.evaluate(()=>{
    const {list,frames,cls,lcp}=window.tsgQA;
    return {list,cls,lcp,frameRate:Math.round(1000*frames.length/frames.reduce((a,b)=>a+b,0)),
      framesAbove50ms:frames.filter(t=>t>50).length,scrollX:document.documentElement.scrollWidth-innerWidth,
      h1:document.querySelectorAll("h1").length,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)};
  });
  const clip=page.video();
  await page.close();
  if(clip)await clip.saveAs(dir+"/portada-"+width+".webm");
  observations.push({width,height,...result,errors});
  await writeFile(dir+"/motion.json",JSON.stringify(observations,null,2));
  console.log(width,result.list.map(l=>l.scene+"@"+l.time).join(" "),result.cls,result.frameRate,errors.length);
}
async function capture(width){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},locale:"es-ES"});
  await page.goto(base);await page.waitForLoadState("networkidle");
  const hero=page.locator("#inicio");
  for(let n=1;n<8;n++){
    await hero.getByRole("button",{name:new RegExp("^Diseño "+n+" para")}).click();
    await page.locator("#inicio[data-scene='"+n+"']").waitFor({timeout:6000});
    await wait(950);
    await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
    await wait(250);
    await page.screenshot({path:gallery+width+"-escena-"+n+".png"});
  }
  for(const section of ["precios","como-funciona","inspiracion"]){
    await page.locator("#"+section).evaluate(el=>el.scrollIntoView({behavior:"instant",block:"start"}));
    await wait(950);
    await page.screenshot({path:after+width+"-"+section+".png"});
  }
  await page.goto(base+"/personalizador");await page.waitForLoadState("networkidle");
  await wait(420);await page.screenshot({path:after+width+"-editor.png"});await page.close();
}
try{
  if(!process.argv.includes("--shots")){
    for(const viewport of [[390,844],[1440,900]])await observe(viewport,true);
    for(const batch of [[[360,800],[430,932]],[[768,1024],[1366,768]],[[1920,1080]]])
      await Promise.all(batch.map(v=>observe(v,false)));
    for(const r of observations){
      assert.deepEqual(r.errors,[]);
      assert.equal(r.h1,1);assert(r.scrollX<=1);
      assert.deepEqual(r.list.slice(0,7).map(x=>x.colour),scenes);
      assert.equal(r.list[7]?.scene,1);
      assert(r.list.slice(1).every(x=>x.loaded>0));
      assert(Math.max(...r.list.map(x=>x.buttonY))-Math.min(...r.list.map(x=>x.buttonY))<=1);
    }
  }
  for(const width of [390,1440])await capture(width);
}finally{await browser.close()}
