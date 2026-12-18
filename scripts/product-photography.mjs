// Run from the repository root. Supply the four retouched RGBA plates in
// outputs/motion/masters or set TSG_MASTER_DIR to the unpacked master folder.
// Neither the original source images nor historical URLs are ever overwritten.
import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const target = "outputs/motion";
export const folder = "public/products/v2";
export const sizes = [320, 800, 1200, 2000];
// These are working sRGB approximations, NOT manufacturer-issued digital values.
// The hoodie codes were confirmed by TSG. For tees the mapping remains provisional.
// EU guide pp. 6–8, checked against ShirtSpace's Gildan web chart and TSG photos.
export const palette = [
  ["negro", "Negro", "Black", "036", "#25282a", "#232227"],
  ["azul-cielo", "Azul cielo", "Light Blue", "069", "#a4c8e1", "#bcd6eb"],
  ["granate", "Granate", "Garnet", "219", "#7d2935", "#46012f"],
  ["rosa", "Rosa", "Light Pink", "020", "#e4c6d4", "#f9bddd"],
  ["azul-petroleo", "Azul petróleo", "Indigo Blue", "080", "#486d87", "#50677f"],
  ["azul-marino", "Azul marino", "Navy", "032", "#263147", "#082a47"],
  ["gris", "Gris oscuro", "Charcoal", "042", "#66676c", "#787878"],
  ["verde-oliva", "Verde oliva", "Military Green", "106", "#5e7461", "#56684d"],
  ["verde-botella", "Verde botella", "Forest Green", "033", "#273b33", "#204128"],
];
export const keys = ["18500-front","18500-back","2000-front","2000-back"];
const registration = {
  // Native pixel coordinates of the fabric bounds, excluding three pixels of edge bleed.
  "18500-front":[45,26,1198,1215], "18500-back":[39,63,1213,1206],
  "2000-front":[119,91,1134,1181], "2000-back":[151,116,1099,1136],
};
const original = {
  "18500-front": "gildan-18500/definitive/sudadera-frontal-lazo-azul-petroleo.webp",
  "18500-back": "gildan-18500/definitive/sudadera-espalda-azul-marino.webp",
  "2000-front": "camiseta/azul-petroleo/front.webp", "2000-back": "camiseta/azul-petroleo/back.webp",
};
const size=2000;
const raw={width:size,height:size,channels:4};
const byte=n=>Math.max(0, Math.min(255, Math.round(n)));
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const hex=a=>"#"+a.map(n=>byte(n).toString(16).padStart(2,"0")).join("");
const luma=(pixels,k)=>pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722;
export const sha=data=>createHash("sha256").update(data).digest("hex");
const plates=process.env.TSG_MASTER_DIR||join(target,"masters");
const layers=join(target,"layers");
const archive=join(target,"catalogue");
const json=(f,data)=>writeFile(f,JSON.stringify(data,null,2)+"\n");
function recipe(model,row) {
  const [slug,label,name,code,guide,shirt]=row;
  const tee=model==="2000", maroon=tee && slug==="granate";
  const base=rgb(maroon?"#5b2b42":guide);
  // For the 2000 use its own garment swatches as a second reference.
  const input=tee?base.map((v,i)=>byte(v*.68+rgb(shirt)[i]*.32)):base;
  return {slug,label,name:maroon?"Maroon":name,code:maroon?"083":code,
    status:tee?"candidato sin confirmar":"referencia confirmada por TSG",
    physicalProof:false,midpoint:hex(input)};
}

async function register(key) {
  const source=await readFile(join(plates,key+".png"));
  const [x,y,right,bottom]=registration[key];
  const meta=await sharp(source).metadata();
  if (meta.width!==1254 || meta.height!==1254 || !meta.hasAlpha) throw Error("Unexpected plate: "+key);
  const w=key.startsWith("18500")?1750:1656,h=1780;
  const sx=right-x+1,sy=bottom-y+1;
  const margin=4;
  const paddingX=Math.round(margin*w/sx),paddingY=Math.round(margin*h/sy);
  const xx=(size-w)/2-paddingX, yy=(size-h)/2-paddingY;
  const width=w+2*paddingX, height=h+2*paddingY;
  let input=source;
  if (key==="2000-front") {
    // Restore the actual customer-supplied woven label instead of synthesised lettering.
    // The old neck tag shows another collection. Retain the Gildan mark only,
    // with an unprinted textile strip instead of an unverified style or size.
    const tagSource="public/products/"+original[key];
    const brand=await sharp(tagSource).extract({left:988,top:282,width:43,height:65})
      .resize(34,48,{fit:"fill"}).png().toBuffer();
    const tag=await sharp(tagSource).extract({left:990,top:289,width:9,height:49})
      .resize(34,80,{fit:"fill"}).composite([{input:brand,top:0,left:0}]).png().toBuffer();
    input=await sharp(source).composite([{input:tag,top:145,left:611}]).png().toBuffer();
  }
  const pixels=await sharp(input).extract({left:x-margin,top:y-margin,width:sx+2*margin,height:sy+2*margin})
    .resize(width,height,{fit:"fill",kernel:"lanczos3"})
    .extend({left:xx,right:xx,top:yy,bottom:yy,background:"#00000000"}).ensureAlpha().raw().toBuffer();
  const mask=Buffer.alloc(size*size), tones=Buffer.alloc(size*size), tag=Buffer.alloc(size*size);
  const samples=[];
  for(let i=0;i<mask.length;i++) {
    const k=i*4, a=pixels[k+3];
    // Tighten stray fractional alpha. Identical edge pixels across all colourways.
    mask[i]=byte((a-14)*255/231);
    const px=i%size,py=(i/size)|0;
    if (!mask[i]) continue;
    tones[i]=byte(luma(pixels,k));
    if(px>=850&&px<1150&&py>=860&&py<1100)samples.push(tones[i]);
    if(key==="2000-front" && px>=Math.round(xx+(611-x+margin)*width/(sx+2*margin)) &&
      px<Math.round(xx+(645-x+margin)*width/(sx+2*margin)) &&
      py>=Math.round(yy+(145-y+margin)*height/(sy+2*margin)) &&
      py<Math.round(yy+(225-y+margin)*height/(sy+2*margin)))tag[i]=255;
  }
  const mid=samples.sort((a,b)=>a-b)[samples.length>>1];
  const one={width:size,height:size,channels:1};
  const low=await sharp(tones,{raw:one}).blur(4).greyscale().raw().toBuffer();
  const texture=Buffer.alloc(mask.length), light=Buffer.alloc(mask.length);
  for(let i=0;i<mask.length;i++){
    texture[i]=byte(128+(tones[i]-low[i])*2);
    light[i]=byte(low[i]+128-mid);
  }
  for(const [suffix,buf] of [["mask",mask],["light",light],["knit",texture],...(key==="2000-front"?[["label",tag]]:[])]) {
    await sharp(buf,{raw:one}).toColourspace("b-w").png().toFile(join(layers,key+"-"+suffix+".png"));
  }
  return {pixels,mask,tag,low,tones,mid,meta:{key,source:original[key],sourceSHA256:sha(await readFile("public/products/"+original[key])),
    masterSHA256:sha(source),maskSHA256:sha(mask),originalPixels:1254,visible:[w,h],mid,registration:registration[key]}};
}

function dye(plate,colour,bow) {
  const {pixels,mask,tag,low,tones,mid}=plate;
  const target=rgb(colour.midpoint), gray=luma(target,0);
  const out=Buffer.alloc(mask.length*4);
  const deep=Math.max(0,1-gray/100);
  const bright=Math.max(0,(gray-125)/105);
  // Keep the achromatic reflectance of woven yarn separate from the dye.
  // Local dodge on the bow brings out its contact shadow in navy and black.
  const table=Array.from({length:3},()=>new Uint8Array(4096));
  for(let v=0;v<4096;v++){
    const d=(v-2048)/8;
    for(let c=0;c<3;c++){
      const channel=target[c];
      const slope=(.75+.25*channel/mid)*(1+.12*deep);
      const toe=Math.max(1,channel-3), head=Math.max(1,251-channel);
      const result=d<0?channel+toe*Math.tanh(d*slope/toe):channel+head*(1-Math.exp(-d*(1.16+.2*deep+.16*bright)/head));
      table[c][v]=byte(result);
    }
  }
  const sum=[0,0,0];let count=0;
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    const k=i*4,x=i%size,y=(i/size)|0;
    out[k+3]=mask[i];
    if(tag[i]){for(let c=0;c<3;c++)out[k+c]=pixels[k+c];continue}
    const edge=mask[i]<255;
    let v=tones[i]-mid+(tones[i]-low[i])*(edge?0:.18+.12*deep);
    if(bow && x>785 && x<1215 && y>413 && y<730){
      const blend=Math.max(0,1-((x-1000)/214)**2-((y-573)/154)**2);
      v+=blend*(deep*8+Math.max(-5,Math.min(12,(tones[i]-low[i])*.28)));
    }
    const idx=Math.max(0,Math.min(4095,Math.round(v*8)+2048));
    for(let c=0;c<3;c++)out[k+c]=table[c][idx];
    if(x>=850&&x<1150&&y>=860&&y<1100){for(let c=0;c<3;c++)sum[c]+=out[k+c];count++}
  }
  return {out,swatch:hex(sum.map(n=>n/count))};
}

async function produce(key,plate,row) {
  const [model,side]=key.split("-");
  const colour=recipe(model,row);
  const directory=join(folder,model,colour.slug);
  await mkdir(directory,{recursive:true});
  const {out,swatch}=dye(plate,colour,key==="18500-front");
  const prefix=key+"-"+colour.slug;
  const master=join(archive,prefix+".png");
  const info=await sharp(out,{raw}).withIccProfile("srgb").png({compressionLevel:6}).toFile(master);
  const files={};
  for(const dim of sizes){
    const filename=side+"-"+dim+".webp";
    const data=await sharp(out,{raw}).resize(dim,dim)
      .webp({quality:dim===2000?94:dim===1200?88:dim===800?84:78,alphaQuality:100,effort:5,smartSubsample:true}).toBuffer();
    await writeFile(join(directory,filename),data);
    files[dim]={bytes:data.length,sha256:sha(data)};
  }
  console.log(prefix,swatch,files[800].bytes,files[2000].bytes);
  return {...colour,model,side,swatch,masterBytes:info.size,masterSHA256:sha(await readFile(master)),files};
}
async function run(){
  const pilot=process.argv.includes("--pilot");
  for(const path of [archive,layers,folder])await mkdir(path,{recursive:true});
  const records=[],profiles=[];
  const samples={"18500":{},"2000":{}};
  for(const key of (pilot?keys.slice(0,2):keys)){
    const plate=await register(key);
    profiles.push(plate.meta);
    const ordered=pilot?palette.slice(0,3):[palette[5],palette[8],palette[3],palette[0],palette[1],palette[2],palette[4],palette[6],palette[7]];
    for (let i=0;i<ordered.length;i+=3) {
      const results=await Promise.all(ordered.slice(i,i+3).map(row=>produce(key,plate,row)));
      for(const row of results){
        records.push(row);
        if(row.side==="front")samples[row.model][row.slug]=row.swatch;
      }
    }
  }
  const index={version:2,sourceRevision:"512cfc0",method:"Cuatro matrices retocadas con ImageGen desde archivos de TSG. Registro común y coloración sRGB mediante Sharp. Las muestras textiles siguen pendientes.",
    sources:["https://online.flippingbook.com/view/137657560/6/","https://online.flippingbook.com/view/137657560/7/","https://online.flippingbook.com/view/137657560/8/","https://www.shirtspace.com/gildan-color-guide","https://www.t-shirtsdirect.co.uk/uploads/cms/18500.pdf","https://www.pencarrie.com/catalogue/products/GD02/specsheet"],profiles,records};
  await json(pilot?join(target,"pilot.json"):"docs/product-photography-v2.json",index);
  if(!pilot)await json("lib/product-swatches-v2.json",samples);
}
if(process.argv[1]===fileURLToPath(import.meta.url))await run();
