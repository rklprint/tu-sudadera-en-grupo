/**
 * Run against a local Next start server. QA_TLS_DIR contains key.pem and cert.pem.
 * Usage: node tests/browser/print-matrix.mjs http://127.0.0.1:4173
 * All samples are synthetic. This test never submits a form or saves a quote.
 */
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:https";
import { createRequire } from "node:module";
import { join } from "node:path";

const { chromium, webkit } = createRequire(import.meta.url)("playwright");
const base = process.argv[2] || "http://127.0.0.1:4173";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error("Se requiere una dirección local de prueba.");
const certificates = process.env.QA_TLS_DIR;
if (!certificates) throw Error("Falta QA_TLS_DIR con key.pem y cert.pem.");
const tls = createServer({
  key: await readFile(join(certificates, "key.pem")),
  cert: await readFile(join(certificates, "cert.pem")),
}, (incoming, outgoing) => {
  const upstream = request({
    hostname: "127.0.0.1", port: new URL(base).port, path: incoming.url,
    method: incoming.method, headers: {
      ...incoming.headers, "x-forwarded-proto": "https",
      "x-forwarded-host": incoming.headers.host, "x-forwarded-port": String(tls.address().port),
    },
  }, response => {
    outgoing.writeHead(response.statusCode, response.headers);
    response.pipe(outgoing);
  });
  upstream.on("error", () => { outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(upstream);
});
await new Promise((resolve, reject) => tls.once("error", reject).listen(0, "127.0.0.1", resolve));
tls.unref();

const origin = "https://127.0.0.1:" + tls.address().port;
const root = "outputs/motion/estampados";
const models = { "18500": "sudadera-gildan-18500", "2000": "camiseta-personalizada" };
const colours = ["granate", "azul-cielo", "rosa", "azul-petroleo", "azul-marino", "gris", "verde-oliva", "verde-botella", "negro"];
const labels = ["Granate", "Azul cielo", "Rosa", "Azul petróleo", "Azul marino", "Gris", "Verde oliva", "Verde botella", "Negro"];
const artwork = ["x", "number27", "number10", "colegas", "torredonjimeno", "tarragona"];
const designs = ["X", "27", "10", "Los colegas", "Torredonjimeno", "Tarragona"];
const lengths = [0, 1, 5, 12, 25, 31, 50, 75, 100];
const synthetic = Array.from({ length: 100 }, (_, i) =>
  ["Leo", "Noa", "Ada", "Raúl", "Mar", "Ana", "Iván", "Sol", "Luz", "Pau"][i % 10] + " " + String.fromCharCode(65 + Math.floor(i / 10)));
synthetic[0] = "María José";
const buttons = (page, group) => page.getByRole("group", { name: group, exact: true }).getByRole("button");
const btn = (page, name) => page.getByRole("button", { name, exact: true });
const selectStep = (page, n) => page.getByRole("list", { name: "Pasos del personalizador" }).getByRole("button").nth(n).click();
const view = page => page.locator("aside .product-preview-stack");

async function compose(rows, columns, images, caption, file, size) {
  const pad = 32, left = 195, header = 130, gutter = 8;
  const width = left + columns.length * (size + gutter) + pad;
  const height = header + rows.length * (size + gutter) + pad;
  const labels = ['<rect width="100%" height="100%" fill="#f4f0e7"/>',
    '<text x="32" y="46" font-weight="bold" font-size="32">' + caption + '</text>'];
  const layers = [];
  for (const [j, title] of columns.entries()) {
    labels.push('<text text-anchor="middle" x="' + (left + j * (size + gutter) + size / 2) + '" y="100">' + title + '</text>');
  }
  for (const [i, title] of rows.entries()) {
    const top = header + i * (size + gutter);
    labels.push('<text x="32" y="' + (top + size / 2) + '">' + title + '</text>');
    for (let j = 0; j < columns.length; j++) {
      const input = await sharp(images[i * columns.length + j]).resize(size, size, { fit: "contain", background: "#0b1830" }).png().toBuffer();
      layers.push({ input, top, left: left + j * (size + gutter) });
    }
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' +
    '<g fill="#0b1830" font-family="Arial, sans-serif" font-size="21">' + labels.join("") + '</g></svg>';
  await sharp(Buffer.from(svg)).composite(layers).png().toFile(join(root, file));
}

async function settle(page, model, colour, side = "back") {
  await page.waitForFunction(({model, colour, side}) => {
    const stage = document.querySelector("aside .product-preview-stack");
    if (!stage || stage.ariaBusy === "true" || stage.querySelectorAll("picture img").length !== 1) return false;
    const img = stage.querySelector("picture img");
    return img?.complete && img.naturalWidth && img.currentSrc.includes("/v2/" + model + "/" + colour + "/" + side + "-");
  }, {model, colour, side});
  await view(page).locator("picture img").evaluate(image => image.decode());
}

async function open(page, model) {
  await page.goto(origin + "/personalizador?productSlug=" + models[model] + "&color=Azul+marino&side=back&designStyle=number27", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => history.state?.tsgPresetApplied);
  await page.evaluate(() => document.fonts.ready);
  await settle(page, model, "azul-marino");
}

async function permutations(page, model, captures, results) {
  await open(page, model);
  const pictures = [];
  for (const [i, colour] of colours.entries()) {
    await selectStep(page, 0);
    const swatches = buttons(page, "Color de la prenda");
    assert.equal(await swatches.count(), 9);
    await swatches.nth(i).click();
    await settle(page, model, colour);
    await selectStep(page, 1);
    const choices = buttons(page, "Diseño de espalda");
    assert.equal(await choices.count(), 6);
    const ink = ["rosa", "azul-cielo"].includes(colour) ? "Negro" : "Blanco";
    await btn(page, "Estampado " + ink).click();
    for (const [j, design] of artwork.entries()) {
      await choices.nth(j).click();
      assert.equal(await choices.nth(j).getAttribute("aria-pressed"), "true");
      assert.equal(await choices.nth(j).locator(".design-thumbnail").getAttribute("data-design"), design);
      const print = view(page).locator(".product-preview-artwork");
      if (j < 3) {
        const svg = print.locator("svg[role=img]");
        assert.ok((await svg.getAttribute("aria-label")).includes(" · " + designs[j] + " · "));
      } else {
        const src = await print.locator("img").evaluate(async image => { await image.decode(); return new URL(image.currentSrc).pathname; });
        assert.equal(src, "/designs/approved/" + design + ".webp");
      }
      const bounds = await print.evaluate(node => {
        const rect = node.getBoundingClientRect();
        const canvas = node.parentElement.getBoundingClientRect();
        return [rect.x - canvas.x, rect.y - canvas.y, rect.width, rect.height].map(n => Math.round(n / canvas.width * 1000) / 10);
      });
      const expected = model === "18500" ? [35.75, 34, 28.5, 40] : [35, 24, 30, 42];
      assert.ok(bounds.every((value, i) => Math.abs(value - expected[i]) < .06), JSON.stringify({ model, colour, design, bounds }));
      results.combinations.push({ model, colour, design, ink, bounds });
      if (captures) {
        const file = join(root, "prendas", model + "-" + colour + "-" + design + ".png");
        await view(page).screenshot({ path: file, animations: "disabled" });
        pictures.push(file);
      }
    }
  }
  if (captures) await compose(labels.map((label, i) => model === "18500" && i === 5 ? "Gris oscuro" : label),
    designs, pictures, "TSG Studio   /   Gildan " + model + "   /   54 combinaciones", model + "-estampados.png", 328);
}

async function listSizes(page, captures, results) {
  await open(page, "18500");
  await selectStep(page, 1);
  const pictures = [];
  for (const n of lengths) for (let j = 0; j < 3; j++) {
    await buttons(page, "Diseño de espalda").nth(j).click();
    const entries = synthetic.slice(0, n);
    await page.locator("textarea").fill(entries.join("\n"));
    const svg = view(page).locator(".product-preview-artwork svg");
    const actual = await svg.evaluate(el => ({
      example: el.hasAttribute("data-example"),
      names: [...el.querySelectorAll("g g text")].flatMap(node => node.textContent.split(" · ")),
      label: el.getAttribute("aria-label"),
    }));
    assert.equal(actual.example, n === 0);
    if (n) assert.deepEqual(actual.names, entries);
    else assert.ok(actual.names.length > 0);
    results.lists.push({ design: artwork[j], count: n, rendered: actual.names.length, proof: actual.label.includes("revisar") });
    if (captures) {
      await btn(page, "Encuentra tu nombre").click();
      const zoom = page.getByRole("dialog", { name: "Vista ampliada de la prenda" });
      const file = join(root, "listas", artwork[j] + "-" + n + ".png");
      await zoom.locator("svg[role=img]").screenshot({ path: file, animations: "disabled" });
      pictures.push(file);
      await btn(zoom, "Cerrar").click();
      await zoom.waitFor({ state: "hidden" });
    }
  }
  if (captures) await compose(lengths.map(n => n === 0 ? "Ejemplo" : String(n)), designs.slice(0, 3), pictures,
    "TSG Studio   /   Nombres en el estampado", "nombres.png", 490);
}

async function rapidChanges(page, model, results) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, model);
  const started = [];
  await page.route("**/products/v2/**", async route => {
    const src = route.request().url();
    started.push(src);
    const i = colours.findIndex(c => src.includes("/" + c + "/"));
    // Make older replies finish after the final choice.
    await new Promise(resolve => setTimeout(resolve, (8 - i) * 55));
    await route.continue().catch(() => {});
  });
  for (const side of ["front", "back"]) {
    await btn(page.locator("aside"), side === "front" ? "Delante" : "Espalda").click();
    await settle(page, model, side === "front" ? "azul-marino" : "negro", side);
    const changes = buttons(page, "Color de la prenda");
    const start = started.length;
    for (let i = 0; i < 9; i++) {
      await changes.nth(i).evaluate(button => button.click());
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    }
    await settle(page, model, "negro", side);
    await page.waitForTimeout(500);
    await settle(page, model, "negro", side);
    assert.equal(await changes.nth(8).getAttribute("aria-pressed"), "true");
    assert.equal(await view(page).locator(".product-preview-frame").count(), 1);
    assert.ok(started.slice(start).every(path => path.endsWith("-1200.webp")), "Duplicate mobile fallback during desktop changes");
    results.bursts.push({ model, side, clicks: 9, requests: started.length - start, final: "negro" });
  }
}

async function delivery(browser, result) {
  for (const [width, size] of [[390, 800], [1440, 1200]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce",
      ignoreHTTPSErrors: true, locale: "es-ES" });
    const downloaded = [];
    page.on("requestfinished", request => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/products/v2/")) downloaded.push(path);
    });
    await open(page, "18500");
    await btn(page, "Granate").click();
    await settle(page, "18500", "granate");
    await btn(page.locator("aside"), "Delante").click();
    await settle(page, "18500", "granate", "front");
    assert.deepEqual(downloaded, ["azul-marino/back", "granate/back", "granate/front"]
      .map(key => "/products/v2/18500/" + key + "-" + size + ".webp"));
    await btn(page, "Ampliar prenda").click();
    const zoom = page.getByRole("dialog", { name: "Vista ampliada de la prenda" });
    const zoomURL = await zoom.locator("picture img").evaluate(async img => { await img.decode(); return new URL(img.currentSrc).pathname; });
    assert.equal(zoomURL, "/products/v2/18500/granate/front-2000.webp");
    result.delivery.push({ width, size, downloaded });
    await page.close();
  }
}

async function run(engine, browserType) {
  const browser = await browserType.launch(engine === "chromium" ? process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" } : {});
  const result = { engine, combinations: [], lists: [], bursts: [], delivery: [], errors: [] };
  try {
    await delivery(browser, result);
    console.log(engine, "responsive delivery OK");
    for (const test of ["garments", "lists", "bursts"]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1010 }, reducedMotion: "reduce",
        serviceWorkers: "block", ignoreHTTPSErrors: true, locale: "es-ES" });
      page.setDefaultTimeout(12000);
      page.on("pageerror", error => result.errors.push(error.message));
      page.on("response", r => { if (r.status() >= 400) result.errors.push([r.status(), r.url()]); });
      const captures = engine === "chromium";
      if (test === "garments") {
        for (const model of Object.keys(models)) await permutations(page, model, captures, result);
      } else if (test === "lists") await listSizes(page, captures, result);
      else {
        for (const model of Object.keys(models)) {
          await rapidChanges(page, model, result);
          await page.unrouteAll({ behavior: "wait" });
        }
      }
      await page.close();
      console.log(engine, test, "OK");
    }
    assert.equal(result.combinations.length, 108);
    assert.equal(result.lists.length, 27);
    assert.equal(result.bursts.length, 4);
    assert.deepEqual(result.errors, []);
    await writeFile(join(root, engine + ".json"), JSON.stringify(result, null, 2));
  } finally { await browser.close(); }
}

try {
  await mkdir(join(root, "prendas"), { recursive: true });
  await mkdir(join(root, "listas"), { recursive: true });
  await Promise.all([run("chromium", chromium), run("webkit", webkit)]);
} finally { tls.close(); }
