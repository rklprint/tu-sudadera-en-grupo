// Compare the decoded derivatives, not just the recipes. No physical colour claim.
import assert from "node:assert/strict";
import { readFile,writeFile,mkdir } from "node:fs/promises";
import sharp from "sharp";
import { sizes,keys,target,folder,sha,palette } from "./product-photography.mjs";

const pilot=process.argv.includes("--pilot");
const file=pilot?target+"/pilot.json":"docs/product-photography-v2.json";
const {records}=JSON.parse(await readFile(file,"utf8"));
const radians=Math.PI/180;
const cos=d=>Math.cos(d*radians);
const sin=d=>Math.sin(d*radians);
function lab(rgb){
  const [r,g,b]=rgb.map(v=>v/255).map(v=>v>.04045?((v+.055)/1.055)**2.4:v/12.92);
  const [x,y,z]=[(.4124564*r+.3575761*g+.1804375*b)/.95047,.2126729*r+.7151522*g+.072175*b,
    (.0193339*r+.119192*g+.9503041*b)/1.08883].map(v=>v>(6/29)**3?Math.cbrt(v):v*(29/6)**2/3+4/29);
  return [116*y-16,500*(x-y),200*(y-z)];
}
function de00([l,a,b],[L,A,B]){
  const factor=v=>Math.sqrt(v**7/(v**7+25**7));
  const g=1+.5*(1-factor((Math.hypot(a,b)+Math.hypot(A,B))/2));
  const c=Math.hypot(g*a,b),C=Math.hypot(g*A,B);
  const h=(360+Math.atan2(b,g*a)/radians)%360,H=(360+Math.atan2(B,g*A)/radians)%360;
  const dl=L-l,dc=C-c;
  const dh=2*Math.sqrt(c*C)*sin((Math.abs(H-h)<=180?H-h:H-h+(H>h?-360:360))/2);
  const m=c*C===0?H+h:Math.abs(H-h)<=180?(H+h)/2:(H+h+(H+h<360?360:-360))/2;
  const mean=(C+c)/2,t=1-.17*cos(m-30)+.24*cos(2*m)+.32*cos(3*m+6)-.2*cos(4*m-63);
  const light=((l+L)/2-50)**2;
  const x=dl/(1+.015*light/Math.sqrt(20+light)),y=dc/(1+.045*mean),z=dh/(1+.015*mean*t);
  return Math.sqrt(x*x+y*y+z*z-2*factor(mean)*sin(60*Math.exp(-(((m-275)/25)**2)))*y*z);
}
// Sharma et al. CIEDE2000 reference pair.
assert(Math.abs(de00([50,2.6772,-79.7751],[50,0,-82.7485])-2.0425)<.0001);
function samples(pixels,n){
  return [[.4,.4],[.59,.4],[.5,.51],[.42,.575],[.58,.575]].map(([x,y])=>{
    const values=[[],[],[]];
    for(let i=Math.round((x-.027)*n);i<Math.round((x+.027)*n);i++)
      for(let j=Math.round((y-.027)*n);j<Math.round((y+.027)*n);j++){
        const k=4*(j*n+i);
        assert.equal(pixels[k+3],255);
        for(let c=0;c<3;c++)values[c].push(pixels[k+c]);
      }
    return lab(values.map(v=>v.sort((a,b)=>a-b)[v.length>>1]));
  });
}
const directory=target+"/laminas";
await mkdir(directory,{recursive:true});
const tests=[],errors=[];
const source=(key,row)=>target+"/catalogue/"+key+"-"+row.slug+".png";
const sheetPath=slug=>directory+"/"+slug+".jpg";
async function sheet(slug,heading,cells,width,height,columns=3){
  const w=columns*width+100,h=Math.ceil(cells.length/columns)*(height+72)+224;
  const images=[],labels=[];
  for(const [i,[asset,label,colour]] of cells.entries()){
    const x=50+(i%columns)*width,y=158+Math.floor(i/columns)*(height+72);
    const input=await sharp(asset).resize(width-18,height,{fit:"contain",background:"#f9f8f3"}).flatten({background:"#f9f8f3"}).png().toBuffer();
    images.push({input,top:y,left:x+9});
    labels.push('<circle cx="'+(x+32)+'" cy="'+(y+height+29)+'" r="11" fill="'+colour+'"/><text x="'+(x+56)+'" y="'+(y+height+37)+'" font-size="24">'+label+'</text>');
  }
  const cover=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="#f4f0e7"/><g fill="#0b1830" font-family="Arial"><text x="60" y="52" font-weight="bold" letter-spacing="3" font-size="19">TU SUDADERA EN GRUPO   /   ESTUDIO DE PRODUCTO</text><text x="58" y="118" font-size="54" font-weight="bold">'+heading+'</text>'+labels.join("")+'<text x="60" y="'+(h-28)+'" fill="#246786" font-size="18">TSG   /   02     ·     Muestras de pantalla en sRGB. El tejido puede variar.</text></g></svg>');
  await sharp(cover).composite(images).jpeg({quality:95,chromaSubsampling:"4:4:4"}).toFile(sheetPath(slug));
}
const knots=[],overlays=[],pilots=[],colours=[];
for(const key of (pilot?keys.slice(0,2):keys)){
  const [model,side]=key.split("-");
  const rows=palette.map(([slug])=>records.find(row=>row.model===model&&row.side===side&&row.slug===slug)).filter(Boolean);
  assert.equal(rows.length,pilot?3:9);
  const heading="Gildan "+model+"   /   "+(side==="front"?"Frontal":"Espalda");
  const masks=new Map();
  const cells=[];
  for(const row of rows){
    const master=source(key,row);
    const name=key+"-"+row.slug;
    const values={};
    let ref;
    for(const dim of [0,...sizes]){
      const n=dim||2000,original=dim===0;
      const data=await readFile(original?master:folder+"/"+model+"/"+row.slug+"/"+side+"-"+n+".webp");
      assert.equal(sha(data),original?row.masterSHA256:row.files[n].sha256);
      const {data:raw,info}=await sharp(data).raw().toBuffer({resolveWithObject:true});
      assert.deepEqual([info.width,info.height,info.channels],[n,n,4]);
      const points=samples(raw,n);
      if(original)ref=points;
      const mask=Buffer.alloc(n*n);
      for(let index=0;index<mask.length;index++)mask[index]=raw[4*index+3];
      if(!masks.has(dim))masks.set(dim,mask);
      const same=masks.get(dim).equals(mask);
      if(!same)errors.push(name+" alpha "+dim);
      const delta=Math.max(...points.map((lab,i)=>de00(lab,ref[i])));
      if(delta>2)errors.push(name+" delta "+dim+" "+delta);
      values[dim||"png"]={sameAlpha:same,maxDeltaE00:+delta.toFixed(5),bytes:data.length};
    }
    tests.push({name,values});
    cells.push([master,row.label,row.swatch]);
    if(key==="18500-front")knots.push([await sharp(master).extract({left:780,top:386,width:440,height:344}).png().toBuffer(),row.label,row.swatch]);
    if(model==="18500"&&["granate","negro","azul-cielo"].includes(row.slug))pilots.push(cells.at(-1));
    if(side==="front")colours.push([await sharp(master).extract({left:760,top:790,width:480,height:240}).png().toBuffer(),row.label+" · "+model+" · "+row.swatch,row.swatch]);
  }
  if(!pilot)await sheet(key,heading,cells,520,490);
  const recompose=await sharp(source(key,rows[0])).flatten({background:"#f9f8f3"}).toBuffer();
  const last=await sharp(source(key,rows.at(-1))).flatten({background:"#f9f8f3"}).toBuffer();
  const mix=await sharp(recompose).ensureAlpha(.5).png().toBuffer();
  const result=await sharp(last).composite([{input:mix}]).png().toBuffer();
  overlays.push([result,heading,"#246786"]);
}
if(pilot)await sheet("pilotos","Gildan 18500   /   Pilotos",pilots,520,500);
else{
  await sheet("lazos","Gildan 18500   /   El lazo",knots,458,344);
  await sheet("superposicion","Superposición al 50 %   /   Negro y verde botella",overlays,710,655,2);
  await sheet("color","Muestras de tejido   /   18500 y 2000",colours,500,241);
}
const result={masters:tests.length,webps:tests.length*sizes.length,patches:5,
  maxDeltaE00:Math.max(...tests.flatMap(t=>Object.values(t.values).map(v=>v.maxDeltaE00))),
  identicalAlpha:tests.every(t=>Object.values(t.values).every(v=>v.sameAlpha)),errors};
await writeFile(target+(pilot?"/pilot-check.json":"/photo-check.json"),JSON.stringify({...result,tests},null,2)+"\n");
console.log(result);
assert.deepEqual(errors,[]);
