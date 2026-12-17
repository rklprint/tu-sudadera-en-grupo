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

const canonicalOrigin = "https://tusudaderaengrupo.es";

function structuredNodes(html) {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]))
    .flatMap((data) => data["@graph"] ?? [data]);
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
  assert.match(html, /<title>Sudaderas y camisetas personalizadas \| Tu Sudadera en Grupo<\/title>/i);
  assert.match(html, /<link(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']https:\/\/tusudaderaengrupo\.es\/["'])[^>]*>/i);
  assert.match(html, /<meta(?=[^>]*\bname=["']description["'])[^>]*>/i);
  const graph = structuredNodes(html);
  const organization = graph.find((entry) => entry["@type"] === "Organization");
  const site = graph.find((entry) => entry["@type"] === "WebSite");
  assert.equal(organization.name, "Tu Sudadera en Grupo");
  assert.equal(organization.logo, canonicalOrigin + "/brand/oso-tsg.jpg");
  assert.equal(site.publisher["@id"], organization["@id"]);
  assert.equal(site.url, canonicalOrigin + "/");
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
    const crumbs = structuredNodes(html).filter((entry) => entry["@type"] === "BreadcrumbList");
    assert.equal(crumbs.length, 1, route);
    assert.deepEqual(crumbs[0].itemListElement.map((item) => [item.position, item.item]), [
      [1, canonicalOrigin + "/"], [2, canonicalOrigin + route],
    ]);
    assert.ok(html.includes('aria-current="page">' + crumbs[0].itemListElement[1].name + '</span>'), route);
    assert.doesNotMatch(html, /RKL Print|C[oó]rdoba/i, route);
  }
});

test("public content is server-rendered and the guided editor has a dedicated route", async () => {
  const home=await (await fetchPath('/')).text();
  assert.match(home,/Diseñar mi sudadera/);
  assert.match(home,/aria-label="Color de la sudadera de portada"/);
  assert.match(home,/designStyle=number27/);
  assert.match(home,/href="#precios"[^>]*>(?:(?!<\/a>)[\s\S])*?Calcular precio/i);
  assert.match(home,/Del chat a la espalda/);
  assert.match(home,/Conversación de ejemplo/);
  assert.match(home,/Saltar historia/);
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
});

test("the price guide compares both garments in the initial HTML, including quote-only bands", async () => {
  const response = await fetchPath("/precios");
  assert.equal(response.status, 200);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const rows = [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/gi)][0]?.[1];
  assert.ok(rows);
  assert.match(rows, /21–30<\/th><td>26(?:\s|&nbsp;)*€<\/td><td>11(?:\s|&nbsp;)*€/);
  for (const range of ["1–4", "100 o más"]) {
    assert.ok(rows.includes(range + "</th><td>A consultar</td><td>A consultar</td>"), range);
  }
  assert.match(html, /Cantidad exacta/);
});

test("each garment can be selected from a design in the server-rendered gallery", async () => {
  const html = (await (await fetchPath("/disenos")).text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  assert.match(html, /<h1[^>]*>Diseños para sudaderas y camisetas de grupo/);
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => new URL(match[1].replaceAll("&amp;", "&"), "https://tsg.test"));
  for (const slug of ["sudadera-gildan-18500", "camiseta-personalizada"]) {
    assert.ok(links.some(link => link.pathname === "/personalizador"
      && link.searchParams.get("productSlug") === slug && link.searchParams.get("designStyle") === "number27"), slug);
  }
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
  const listed = [...sitemapText.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.ok(listed.includes(canonicalOrigin + "/precios"));
  assert.ok(listed.includes(canonicalOrigin + "/camisetas-personalizadas"));
  assert.ok(listed.includes(canonicalOrigin + "/sudaderas-personalizadas"));
  assert.equal(listed.length, new Set(listed).size);
  const titles = new Set();
  for (const url of listed) {
    const pathname = new URL(url).pathname;
    const response = await fetchPath(pathname);
    assert.equal(response.status, 200, pathname);
    const html = await response.text();
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), pathname);
    assert.ok(html.includes('property="og:url" content="' + url + '"'), pathname);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), pathname);
    titles.add(title);
  }
  assert.doesNotMatch(sitemapText, /\/admin|\/pedido|\/participante|\/pago/i);

  const privatePage = await fetchPath("/pedido/TSG-DEMO");
  assert.equal(privatePage.status, 200);
  const privateHtml = await privatePage.text();
  assert.match(privateHtml, /<meta(?=[^>]*name=["']robots["'])(?=[^>]*content=["']noindex, nofollow[^"']*["'])/i);
  assert.doesNotMatch(privateHtml, /rel="canonical"/);

  const missing = await fetchPath("/esta-ruta-no-existe");
  assert.equal(missing.status, 404);
  const missingHtml = await missing.text();
  assert.match(missingHtml, /<meta(?=[^>]*name="robots")(?=[^>]*content="noindex)/i);
  assert.doesNotMatch(missingHtml, /rel="canonical"|<meta(?=[^>]*name="robots")(?=[^>]*content="index\b)/i);

  const preset = await (await fetchPath("/personalizador?color=Granate&quantity=25")).text();
  assert.ok(preset.includes('rel="canonical" href="' + canonicalOrigin + '/personalizador"'));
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
  assert.match(instagram, /href="[^"]*utm_source=instagram#inspiracion"[^>]*>Elegir diseño/);
  assert.match(instagram, /solo se envía cuando pulses Enviar/);
});

test("occasion guides open their featured hoodie, colour and back design and link to pricing", async () => {
  const examples = [
    ["sudaderas-colegios-institutos", "Azul cielo", "x"],
    ["sudaderas-fin-de-curso", "Azul marino", "number27"],
    ["sudaderas-viaje-estudios", "Azul petróleo", "x"],
    ["sudaderas-penas", "Verde botella", "colegas"],
    ["sudaderas-equipos-clubes", "Negro", "number10"],
  ];
  for (const [slug, color, design] of examples) {
    const response = await fetchPath("/" + slug);
    assert.equal(response.status, 200, slug);
    const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const links = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)]
      .map((match) => new URL(match[1].replaceAll("&amp;", "&"), canonicalOrigin));
    assert.ok(links.some((url) => url.pathname === "/personalizador"
      && url.searchParams.get("productSlug") === "sudadera-gildan-18500"
      && url.searchParams.get("color") === color
      && url.searchParams.get("designStyle") === design), slug);
    assert.ok(links.some((url) => url.pathname === "/precios" && url.hash === "#precios"), slug);
    assert.ok(links.some((url) => url.pathname === "/sudaderas-personalizadas" && url.hash === "#tarifas"), slug);
    assert.match(html, /aria-label="Guías relacionadas"/, slug);
    if (["number27", "x", "number10"].includes(design)) {
      assert.match(html, /<svg[^>]*data-example="true"/, slug);
      assert.match(html, /Nombres de ejemplo/, slug);
    } else assert.ok(html.includes(`/designs/approved/${design}-thumb.webp`), slug);
  }
});
