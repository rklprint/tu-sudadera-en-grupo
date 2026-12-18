/**
 * Run against a local Next start server. QA_TLS_DIR contains key.pem and cert.pem.
 * Usage: node tests/browser/studio-premium.mjs http://127.0.0.1:4173
 * The sharing API is always intercepted. No link is ever created on the server.
 */
import assert from "node:assert/strict";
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
const sizes = [[320, 568], [360, 800], [375, 667], [390, 844], [430, 932], [768, 1024],
  [640, 360], [844, 390], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]];
const report = [];
const steps = page => page.getByRole("list", { name: "Pasos del personalizador" }).getByRole("button");
const btn = (page, name) => page.getByRole("button", { name, exact: true });

async function open(page) {
  await page.goto(origin + "/personalizador?quantity=31");
  await page.getByText("31 prendas", { exact: false }).first().waitFor();
}

async function matrix(page) {
  await open(page);
  const rows = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (let step = 0; step < 5; step++) {
      const current = steps(page).nth(step);
      await current.click();
      await page.waitForFunction(button => button.getAttribute("aria-current") === "step", await current.elementHandle());
      if (!step) await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const geometry = await page.evaluate(() => {
        const doc = document.documentElement;
        const outside = Array.from(document.querySelectorAll("main :is(button,input,select,textarea,summary)"))
          .filter(control => {
            const box = control.getBoundingClientRect();
            return box.width && box.height && (box.right > doc.clientWidth + 1 || box.left < -1);
          }).map(control => control.tagName);
        const price = document.querySelector('[aria-label="Precio del grupo"]').getBoundingClientRect();
        const title = document.querySelector("main h2").getBoundingClientRect();
        const stage = document.querySelector("aside").getBoundingClientRect();
        return {
          overflow: doc.scrollWidth > doc.clientWidth + 1 || outside.length > 0,
          priceVisible: price.bottom <= window.innerHeight + 1 && price.top >= 0,
          titleVisible: title.bottom <= price.top + 1 &&
            (window.innerWidth > 900 || window.innerHeight <= 530 || title.top >= stage.bottom - 3),
        };
      });
      const row = { width, height, step: step + 1, ...geometry };
      assert.ok(!row.overflow && row.priceVisible && row.titleVisible, JSON.stringify(row));
      rows.push(row);
    }
  }
  return rows;
}

async function photos(page) {
  await open(page);
  const view = page.getByRole("complementary", { name: "Vista de la prenda" });
  await view.locator("picture img").evaluate(img => img.decode());
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/v2/18500/granate/back-*.webp", async route => { await gate; await route.continue(); });
  try {
    await btn(page, "Granate").click();
    await view.locator('[aria-busy="true"]').waitFor();
    assert.equal(await view.locator('.product-preview-frame[aria-hidden="true"] picture img').count(), 1);
    await btn(page, "Rosa").click();
    await view.locator('[aria-busy="false"]').waitFor();
  } finally { release(); }
  await view.locator("picture img").evaluate(img => img.decode());
  assert.equal(await view.locator("picture img").count(), 1);
  assert.match(await view.locator("picture img").getAttribute("alt"), /Rosa/);
  await page.route("**/v2/18500/verde-botella/back-*.webp", route => route.abort());
  await btn(page, "Verde botella").click();
  await view.getByText(/Imagen de esta variante pendiente/).waitFor();
  await btn(page, "Azul marino").click();
  await view.locator('[aria-busy="false"]').waitFor();
  await view.locator("picture img").evaluate(img => img.decode());
  assert.match(await view.locator("picture img").getAttribute("alt"), /Azul marino/);
  return { retainedWhileLoading: true, lastChangeWins: true, missingVariantAndRecovery: true };
}

async function mockShare(page) {
  let payload;
  let revoked = false;
  await page.route("**/api/disenos-compartidos**", async route => {
    const req = route.request();
    if (req.method() === "POST") payload = req.postDataJSON();
    if (req.method() === "DELETE") revoked = true;
    await route.fulfill({ status: 200, json: {
      available: true, token: "test-only", revokeKey: "test-only", expiresAt: Date.now() + 86400000,
    } });
  });
  await open(page);
  const menu = steps(page);
  await menu.nth(1).click();
  await page.locator("textarea").fill("Pablo\nElena");
  await menu.nth(4).click();
  const disclose = page.getByText("Compartir con el grupo", { exact: true });
  await disclose.click();
  await page.getByRole("checkbox").check();
  await btn(page, "Crear enlace durante 7 días").click();
  await page.getByLabel("Enlace de la copia compartida").waitFor();
  assert.equal(payload.design.names, "Pablo\nElena");
  assert.equal(payload.design.frontTexts, undefined);
  assert.equal(payload.design.quantity, 31);
  await menu.nth(0).click();
  await btn(page, "Granate").click();
  await btn(page, "Volver a Resumen").click();
  await disclose.click();
  await page.getByText(/corresponde a otra versión/).waitFor();
  assert.equal(await page.getByLabel("Enlace de la copia compartida").count(), 0);
  await btn(page, "Desactivar enlace").click();
  await page.getByRole("checkbox").waitFor();
  assert.equal(revoked, true);
  return { simulated: true, filteredFields: true, outdatedLinkHidden: true, revoked: true };
}

try {
  await mkdir("outputs/motion", { recursive: true });
  for (const [engine, browserType] of Object.entries({ chromium, webkit })) {
    const browser = await browserType.launch(engine === "chromium" && process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH } : {});
    try {
      const result = { engine };
      for (const check of [matrix, photos, mockShare]) {
        const page = await browser.newPage({ locale: "es-ES", viewport: { width: 390, height: 844 },
          ignoreHTTPSErrors: true, reducedMotion: "reduce" });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        result[check.name] = await check(page);
        assert.deepEqual(errors, [], engine + " / " + check.name);
        await page.close();
      }
      report.push(result);
      console.log(engine, result.matrix.length, "distribuciones, carga de fotos y enlaces simulados correctos");
      await writeFile("outputs/motion/estudio.json", JSON.stringify(report, null, 2));
    } finally { await browser.close(); }
  }
} finally { tls.close(); }
