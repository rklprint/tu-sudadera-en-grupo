// Narrow CSS viewport emulates 200% zoom on a 1280px-wide desktop.
import {createRequire} from "node:module";
import {readFile,writeFile} from "node:fs/promises";
import {request} from "node:http";
import {createServer} from "node:https";
import assert from "node:assert/strict";
const {chromium,webkit}=createRequire(import.meta.url)("playwright");
const port=Number(process.env.QA_PORT||4173),dir=process.env.QA_TLS_DIR;
const tls=createServer({key:await readFile(dir+"/key.pem"),cert:await readFile(dir+"/cert.pem")},(req,res)=>{
  const upstream=request({hostname:"127.0.0.1",port,path:req.url,headers:{...req.headers,
    "x-forwarded-proto":"https","x-forwarded-host":req.headers.host,"x-forwarded-port":String(tls.address().port)}},
    r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)});
  upstream.on("error",()=>{res.writeHead(502);res.end()});
  req.pipe(upstream);
});
await new Promise(ok=>tls.listen(0,"127.0.0.1",ok));
tls.unref();
const origin="https://127.0.0.1:"+tls.address().port;
const pages=["/","/personalizador","/presupuesto","/instagram","/precios","/disenos",
  "/sudaderas-personalizadas","/sudaderas-fin-de-curso","/sudaderas-viaje-estudios",
  "/sudaderas-equipos-clubes","/sudaderas-penas","/sudaderas-colegios-institutos","/camisetas-personalizadas"];
const robots=await (await fetch("http://127.0.0.1:"+port+"/robots.txt")).text();
const report={robots,engines:[]};
assert.match(robots,/Disallow: \/\s*$/m);
for(const [engine,browserType] of Object.entries({chromium,webkit})){
  const browser=await browserType.launch(engine==="chromium"?{channel:"chrome"}:{});
  try{
    const page=await browser.newPage({viewport:{width:640,height:414},deviceScaleFactor:2,locale:"es-ES",ignoreHTTPSErrors:true});
    const errors=[],routes=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("response",response=>{if(response.status()>=400)errors.push([response.status(),response.url()])});
    for(const path of pages){
      const response=await page.goto(origin+path);
      await page.evaluate(()=>document.fonts.ready);
      // Avoid interrupting Next prefetch requests with a forced document navigation.
      await page.waitForLoadState("networkidle");
      const data=await page.evaluate(()=>({h1:document.querySelectorAll("h1").length,
        canonical:document.querySelector('link[rel="canonical"]')?.href,
        description:document.querySelector('meta[name=description]')?.content?.length,
        title:document.title,robots:document.querySelector('meta[name=robots]')?.content,
        overflow:document.documentElement.scrollWidth-innerWidth,
        broken:[...document.images].filter(el=>el.complete&&!el.naturalWidth).map(el=>el.currentSrc),
        jsonLd:[...document.querySelectorAll('script[type="application/ld+json"]')].map(el=>JSON.parse(el.textContent)["@type"])}));
      routes.push({path,status:response.status(),headers:response.headers()["x-robots-tag"],...data});
    }
    report.engines.push({engine,routes,errors});
  }finally{await browser.close()}
}
tls.close();
await writeFile("outputs/motion/seo-zoom.json",JSON.stringify(report,null,2));
for(const {engine,routes,errors} of report.engines){
  for(const r of routes){
    if(r.h1!==1||r.overflow>1||r.status!==200||r.broken.length||!r.title||!r.description||!r.headers?.includes("noindex")||!r.robots?.includes("noindex"))console.log(engine,r);
  }
  console.log(engine,routes.length,errors);
  assert.deepEqual(errors,[]);
  for(const r of routes)assert(r.status===200&&r.h1===1&&r.overflow<=1&&!r.broken.length&&r.title&&r.robots?.includes("noindex")&&r.headers.includes("noindex"),r.path);
}
