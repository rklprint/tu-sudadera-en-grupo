// Run against an isolated, compiled site on loopback. No external contact or order.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { createServer } from "node:https";
import { createRequire } from "node:module";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
const { chromium, webkit } = createRequire(import.meta.url)("playwright");
const output = process.env.HERO_OUTPUT || "outputs/motion/hero";
const port = Number(process.env.QA_PORT || 4173);
const dir = process.env.QA_TLS_DIR;
const tls = createServer({
  key: await readFile(join(dir, "key.pem")), cert: await readFile(join(dir, "cert.pem")),
}, (incoming, outgoing) => {
  const upstream = request({
    hostname: "127.0.0.1", port, path: incoming.url, method: incoming.method,
    headers: { ...incoming.headers, "x-forwarded-proto": "https", "x-forwarded-host": incoming.headers.host,
      "x-forwarded-port": String(tls.address().port) },
  }, response => { outgoing.writeHead(response.statusCode, response.headers); response.pipe(outgoing); });
  upstream.on("error", () => { outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(upstream);
});
await new Promise((ok, fail) => tls.once("error", fail).listen(0, "127.0.0.1", ok));
tls.unref();
const base = "https://127.0.0.1:" + tls.address().port;
await mkdir(output, { recursive: true });

const expected = [
  ["para tu clase.", "azul-marino", "number27", "back", "Azul marino"],
  ["para tu graduación.", "granate", "x", "back", "Granate"],
  ["para tu viaje.", "azul-cielo", "number27", "front", "Azul cielo"],
  ["para tu peña.", "verde-botella", "torredonjimeno", "back", "Verde botella"],
  ["para tu equipo.", "negro", "number10", "back", "Negro"],
  ["para tus amigos.", "rosa", "colegas", "back", "Rosa"],
  ["para tu grupo.", "verde-oliva", "x", "back", "Verde oliva"],
];
const storage = "tsg.studio.session.v1";
const button = (page, name) => page.locator("#inicio").getByRole("button", { name, exact: true });
const select = (page, n) => button(page, "Diseño " + n + " " + expected[n - 1][0].slice(0, -1)).click();
const at = (page, n) => page.locator('#inicio[data-scene="' + n + '"]').waitFor();
const read = page => page.evaluate(key => sessionStorage.getItem(key), storage);
const action = page => page.locator("#inicio").getByRole("link", { name: /Probar este diseño/ });

async function open(browser, width, reducedMotion = "no-preference") {
  const errors = [];
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 },
    isMobile: width < 600, hasTouch: width < 600, locale: "es-ES", reducedMotion, ignoreHTTPSErrors: true });
  page.setDefaultTimeout(9500);
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await action(page).waitFor();
  assert.equal(await page.getByRole("heading", { level: 1, name: "Sudaderas personalizadas para grupos." }).count(), 1);
  return { page, errors };
}

async function cycle(browser, engine, width) {
  const { page, errors } = await open(browser, width);
  const started = Date.now();
  await page.evaluate(() => {
    const hero = document.querySelector("#inicio");
    const start = performance.now();
    const frames = [];
    function inspect() {
      const current = hero.querySelector('[data-mode="intro"],[data-mode="current"]');
      const garment = current.querySelector("[data-color]");
      const photo = garment.querySelector("picture img");
      const action = hero.querySelector('a[href*="personalizador"]:not([draggable])');
      const { x, y, bottom } = action.getBoundingClientRect();
      const params = new URL(action.href).searchParams;
      frames.push({ ms: Math.round(performance.now() - start), scene: Number(hero.dataset.scene), x, y,
        visible: bottom <= innerHeight, phrase: hero.querySelector("em > span:last-of-type").textContent,
        color: garment.dataset.color, design: garment.dataset.design, side: garment.dataset.side,
        link: ["color", "designStyle", "side"].map(key => params.get(key)), decoded: photo.complete && photo.naturalWidth > 0 });
    }
    inspect();
    const observer = new MutationObserver(inspect);
    observer.observe(hero, { attributes: true, attributeFilter: ["data-scene"] });
    window.campaignFrames = frames;
  });
  for (const second of [0, 2, 5, 8, 12, 16, 20]) {
    await sleep(Math.max(0, started + second * 1000 - Date.now()));
    await page.screenshot({ path: join(output, engine + "-" + width + "-" + second + "s.png") });
  }
  await page.waitForFunction(() => window.campaignFrames.length >= 8);
  const frames = await page.evaluate(() => window.campaignFrames.slice(0, 8));
  assert.deepEqual(frames.map(f => f.scene), [1, 2, 3, 4, 5, 6, 7, 1]);
  for (const frame of frames) {
    const [phrase, color, design, side, label] = expected[frame.scene - 1];
    assert.deepEqual([frame.phrase, frame.color, frame.design, frame.side], [phrase, color, design, side]);
    assert.deepEqual(frame.link, [label, design, side]);
    assert.ok(frame.visible && frame.decoded, JSON.stringify(frame));
    assert.ok(Math.abs(frame.x - frames[0].x) < 1 && Math.abs(frame.y - frames[0].y) < 1);
  }
  assert.equal(await read(page), null);
  assert.deepEqual(errors, []);
  await page.close();
  return { engine, width, frames };
}

async function interaction(browser, engine) {
  const { page, errors } = await open(browser, 390);
  await button(page, "Pausar presentación").click();
  await sleep(2200);
  await at(page, 1);
  await button(page, "Reanudar presentación").click();
  await at(page, 2);
  await button(page, "Diseño siguiente").click();
  await at(page, 3);
  assert.equal(await page.locator("#inicio").getAttribute("data-paused"), "true");
  const stage = page.getByRole("group", { name: "Ejemplos de personalización" });
  assert.match(await stage.evaluate(el => getComputedStyle(el).touchAction), /pan-y/);
  const swipe = async (x, y) => {
    const pointer = { pointerType: "touch", isPrimary: true, pointerId: 7 };
    await stage.dispatchEvent("pointerdown", { ...pointer, clientX: 140, clientY: 190 });
    await stage.dispatchEvent("pointerup", { ...pointer, clientX: x, clientY: y });
  };
  await swipe(122, 60);
  await at(page, 3);
  await swipe(50, 180);
  await at(page, 4);
  await button(page, "Diseño anterior").click();
  await at(page, 3);
  await button(page, "Diseño anterior").press("ArrowLeft");
  await at(page, 2);
  await select(page, 7);
  await at(page, 7);
  await button(page, "Girar para ver el pecho").click();
  assert.equal(new URL(await action(page).getAttribute("href"), base).searchParams.get("side"), "front");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator('#inicio[data-paused="true"]').waitFor();
  await sleep(2240);
  await at(page, 1);
  assert.equal(await button(page, "Reanudar presentación").count(), 0);
  const viewports = [[320,568], [360,640], [375,667], [390,844], [430,926], [667,375], [768,1024],
    [1024,768], [1280,800], [1366,768], [1440,900], [1920,1080]];
  await select(page, 2);
  await at(page, 2);
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const check = await page.locator("#inicio").evaluate(hero => {
      const line = hero.querySelector("em");
      const button = hero.querySelector('a[href*="personalizador"]:not([draggable])');
      return { overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: line.scrollWidth - line.clientWidth, bottom: Math.round(button.getBoundingClientRect().bottom) };
    });
    assert.ok(check.overflow <= 1 && check.clipped <= 1 && check.bottom <= height, JSON.stringify({ width, height, check }));
  }
  assert.deepEqual(errors, []);
  await page.close();
  return { engine, controls: true, reduced: true, viewports };
}

async function resilience(browser, engine) {
  const { page, errors } = await open(browser, 390, "reduce");
  const initial = await action(page).getAttribute("href");
  let resume;
  const blocked = new Promise(resolve => { resume = resolve; });
  await page.route("**/products/v2/18500/negro/back-*.webp", async route => { await blocked; await route.continue(); });
  await select(page, 5);
  await sleep(465);
  await at(page, 1);
  assert.equal(await action(page).getAttribute("href"), initial);
  resume();
  await at(page, 5);
  await page.route("**/products/v2/18500/rosa/back-*.webp", route => route.abort());
  await select(page, 6);
  await page.locator("#inicio").getByText(/No se pudo cargar esa foto/).waitFor();
  await at(page, 5);
  await select(page, 2);
  await at(page, 2);

  const draft = { version: 2, color: "Azul marino", productSlug: "sudadera-gildan-18500", designStyle: "number10",
    name: "PRUEBA", names: "ANA\nNOA", quantity: 35, printColor: "#eaff00", year: "2027", frontText: "EQUIPO",
    frontType: "name", frontTechnique: "print", sleeveFlag: "spain", sleeveDetail: "", sleeveTechnique: "print" };
  const saved = JSON.stringify({ draft, quantityChosen: true, inkChosen: true });
  await page.evaluate(([key, data]) => sessionStorage.setItem(key, data), [storage, saved]);
  await page.reload();
  await button(page, "Girar para ver el pecho").click();
  await button(page, "Granate").click();
  await select(page, 2);
  await at(page, 2);
  assert.equal(await read(page), saved);
  await action(page).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("link", { name: "Conservar mi diseño" }).waitFor();
  assert.equal(await read(page), saved);
  await dialog.getByRole("link", { name: /Probar en una copia/ }).click();
  await page.waitForURL(u => u.pathname === "/personalizador" && u.searchParams.get("ejemplo") === "1");
  await page.waitForFunction(key => JSON.parse(sessionStorage.getItem(key)).draft.designStyle === "x", storage);
  const copy = JSON.parse(await read(page)).draft;
  assert.deepEqual([copy.color, copy.quantity], ["Granate", 35]);
  await page.getByRole("button", { name: /Recuperar mi diseño/ }).click();
  await page.waitForFunction(key => JSON.parse(sessionStorage.getItem(key)).draft.name === "PRUEBA", storage);
  const restored = JSON.parse(await read(page)).draft;
  for (const key of ["name", "names", "quantity", "printColor", "color", "designStyle", "frontText", "sleeveFlag"]) {
    assert.equal(restored[key], draft[key], key);
  }
  assert.deepEqual(errors, []);
  await page.close();
  return { engine, slowNetwork: true, unavailablePhoto: true, protectedDraftRestored: true };
}

async function initialPhotoAndVisibility(browser, engine) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, ignoreHTTPSErrors: true });
  page.setDefaultTimeout(9500);
  const navy = "**/products/v2/18500/azul-marino/back-*.webp";
  await page.route(navy, route => route.abort());
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await at(page, 3); // The second shot would need the same missing photograph.
  await page.unroute(navy);
  let release;
  const deferred = new Promise(resolve => { release = resolve; });
  await page.route("**/products/v2/18500/granate/back-*.webp", async route => {
    await deferred;
    await route.continue();
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#inicio [data-mode=pending]").waitFor({ state: "attached" });
  await sleep(2200);
  await page.locator("#precios").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await page.locator("#inicio[data-suspended]").waitFor({ state: "attached" });
  release();
  await sleep(700);
  assert.equal(await page.locator("#inicio").getAttribute("data-scene"), "1");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await at(page, 2);
  assert.equal(await read(page), null);
  await page.close();
  return { engine, missingFirstPhoto: true, suspendedOffscreen: true };
}

const report = [];
for (const [engine, driver] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await driver.launch(engine === "chromium" ? { channel: "chrome" } : {});
  try {
    const tasks = await Promise.allSettled([cycle(browser, engine, engine === "chromium" ? 1440 : 390),
      interaction(browser, engine), resilience(browser, engine), initialPhotoAndVisibility(browser, engine)]);
    for (const task of tasks) {
      if (task.status === "rejected") console.error(engine, task.reason);
      else report.push(task.value);
    }
    console.log(engine, tasks.map(task => task.status).join(", "));
    if (tasks.some(task => task.status === "rejected")) process.exitCode = 1;
  } finally {
    await browser.close();
    await writeFile(join(output, "hero-check.json"), JSON.stringify(report, null, 2));
  }
}
tls.close();
