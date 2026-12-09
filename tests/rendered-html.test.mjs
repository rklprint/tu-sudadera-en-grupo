import assert from "node:assert/strict";
import test from "node:test";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
const workerPromise = import(workerUrl.href).then((module) => module.default);
const runtime = {
  APP_ENV: "test",
  ENABLE_DEMO_ROUTES: "true",
  ASSETS: {
    fetch: async () => new Response("Not found", { status: 404 }),
  },
};
const execution = { waitUntil() {}, passThroughOnException() {} };

async function fetchPath(path, accept = "text/html") {
  const worker = await workerPromise;
  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept },
    }),
    runtime,
    execution,
  );
}

test("renders the public homepage with production metadata", async () => {
  const response = await fetchPath("/");

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, /<html[^>]*\blang=["']es["']/i);
  assert.match(html, /<title>Sudaderas personalizadas para colegios y grupos \| Precios claros<\/title>/i);
  assert.match(html, /<link(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']https:\/\/tusudaderaengrupo\.es\/["'])[^>]*>/i);
  assert.match(html, /<meta(?=[^>]*\bname=["']description["'])[^>]*>/i);
  assert.match(html, /application\/ld\+json/i);
  assert.doesNotMatch(html, /codex-preview/i);
  assert.doesNotMatch(html, /RKL Print|C[oó]rdoba/i);
});

test("renders every public SEO landing without thin or broken pages", async () => {
  const routes = [
    "/sudaderas-personalizadas",
    "/sudaderas-colegios-institutos",
    "/sudaderas-fin-de-curso",
    "/sudaderas-penas",
    "/sudaderas-equipos-clubes",
    "/sudaderas-viaje-estudios",
    "/camisetas-personalizadas",
  ];
  for (const route of routes) {
    const response = await fetchPath(route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /<h1\b/i, route);
    assert.match(html, new RegExp(`<link(?=[^>]*rel=["']canonical["'])(?=[^>]*href=["']https:\\/\\/tusudaderaengrupo\\.es${route}["'])`, "i"), route);
    assert.match(html, /application\/ld\+json/i, route);
    assert.doesNotMatch(html, /RKL Print|C[oó]rdoba/i, route);
  }
});

test("public content is server-rendered and the guided editor has a dedicated route", async () => {
  const home=await (await fetchPath('/')).text();
  assert.match(home,/Ver mi diseño/);
  assert.match(home,/href="#precios"[^>]*>(?:(?!<\/a>)[\s\S])*?Calcular precio/i);
  assert.match(home,/Lo organizamos contigo/);
  const priceSelector = home.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "")
    .match(/<section\b[^>]*\bid="precios"[^>]*>[\s\S]*?<\/section>/i)?.[0];
  assert.ok(priceSelector, "El selector de precios se entrega en el HTML inicial");
  assert.match(priceSelector, /Cantidad exacta/);
  assert.match(priceSelector, /type="number"/);
  assert.match(priceSelector, /type="range"/);
  assert.match(priceSelector, /Sudadera personalizada/);
  assert.match(priceSelector, /Camiseta personalizada/);
  assert.match(priceSelector, /21–30 prendas/);
  assert.match(priceSelector, /650(?:\s|&nbsp;)*€ en total · IVA incluido/);
  assert.match(priceSelector, /Personalizar esta prenda/);
  const editor=await (await fetchPath('/personalizador')).text();
  assert.match(editor,/Pasos del personalizador/);assert.match(editor,/Paso .*?1.*? de 5/);
  assert.match(editor,/Prenda y color/);assert.match(editor,/Delantera y extras/);
  const gallery=await (await fetchPath('/disenos')).text();assert.match(gallery,/Vuestro diseño empieza aquí/);
});

test("opens each storefront colour on its own garment and shows the correct size and quantity tables", async () => {
  const visibleHtml = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const home = visibleHtml(await (await fetchPath("/")).text());
  const hrefs = [...home.matchAll(/href="([^"]+)"/g)].map((m) => new URL(m[1].replaceAll("&amp;", "&"), "https://tsg.test"));
  const colors = ["Granate", "Azul cielo", "Rosa", "Azul petróleo", "Azul marino", "Gris", "Verde oliva", "Verde botella", "Negro"];
  for (const [slug, page, groupPrice, sizeWidth] of [
    ["sudadera-gildan-18500", "/sudaderas-personalizadas", 22, 51],
    ["camiseta-personalizada", "/camisetas-personalizadas", 8, 46],
  ]) {
    for (const color of colors) {
      assert.ok(hrefs.some((url) => url.pathname === "/personalizador"
        && url.searchParams.get("productSlug") === slug && url.searchParams.get("color") === color), `${slug}: ${color}`);
    }
    const detail = visibleHtml(await (await fetchPath(page)).text());
    assert.match(detail, new RegExp(`76–99</th><td>${groupPrice}(?:\\s|&nbsp;)*€</td>`));
    assert.match(detail, new RegExp(`scope="row">S</th><td>${sizeWidth}</td>`));
    assert.match(detail, /10–15 días laborables/);
  }
});

test("publishes sitemap and robots while keeping private flows out of search", async () => {
  const robots = await fetchPath("/robots.txt", "text/plain");
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.match(robotsText, /Disallow: \/admin/i);
  assert.match(robotsText, /Sitemap: https:\/\/tusudaderaengrupo\.es\/sitemap\.xml/i);

  const sitemap = await fetchPath("/sitemap.xml", "application/xml");
  assert.equal(sitemap.status, 200);
  const sitemapText = await sitemap.text();
  assert.match(sitemapText, /https:\/\/tusudaderaengrupo\.es\/sudaderas-personalizadas/i);
  assert.match(sitemapText, /https:\/\/tusudaderaengrupo\.es\/camisetas-personalizadas/i);
  assert.doesNotMatch(sitemapText, /\/admin|\/pedido|\/participante|\/pago/i);

  const privatePage = await fetchPath("/pedido/TSG-DEMO");
  assert.equal(privatePage.status, 200);
  assert.match(await privatePage.text(), /<meta(?=[^>]*name=["']robots["'])(?=[^>]*content=["']noindex, nofollow[^"']*["'])/i);
});

test("missing storage exposes contact fallback and forged receipts never render success", async () => {
  const readiness = await fetchPath("/api/consultas", "application/json");
  assert.equal(readiness.status, 200);
  assert.deepEqual(await readiness.json(), { available: false, uploadsAvailable: false, siteKey:null });
  assert.match(readiness.headers.get("cache-control"), /no-store/);
  const direct = await (await fetchPath("/presupuesto")).text();
  assert.match(direct, /Preparar mensaje en WhatsApp/);
  assert.match(direct, /Por confirmar/);
  const forged = await (await fetchPath("/presupuesto/recibido?ref=FAKE&mail=sent")).text();
  assert.doesNotMatch(forged, /Solicitud registrada|confirmación por correo/);
  assert.match(forged, /No podemos confirmar la recepción/);
  const instagram = await (await fetchPath("/instagram")).text();
  assert.match(instagram, /Diseños de referencia/);
  assert.match(instagram, /solo se envía cuando pulses Enviar/);
});
