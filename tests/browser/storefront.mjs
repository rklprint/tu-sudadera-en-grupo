import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createServer } from 'node:https';
import { join } from 'node:path';

const { chromium, webkit } = createRequire(import.meta.url)('playwright');
// Exercise the production HTTPS policy, including WebKit's insecure-request upgrades.
const origin = 'https://127.0.0.1:4174';
const certDirectory = process.env.QA_TLS_DIR;
const tls = createServer({
  key: await readFile(join(certDirectory, 'key.pem')),
  cert: await readFile(join(certDirectory, 'cert.pem')),
}, (incoming, outgoing) => {
  const upstream = request({
    hostname: '127.0.0.1', port: 4173, path: incoming.url,
    method: incoming.method, headers: {
      ...incoming.headers, 'x-forwarded-proto': 'https',
      'x-forwarded-host': incoming.headers.host, 'x-forwarded-port': '4174',
    },
  }, (response) => {
    outgoing.writeHead(response.statusCode, response.headers);
    response.pipe(outgoing);
  });
  upstream.on('error', () => { outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(upstream);
});
await new Promise((resolve, reject) => tls.once('error', reject).listen(4174, '127.0.0.1', resolve));
tls.unref();
const output = 'outputs/qa/';
const colors = {
  'Granate': 'granate', 'Azul cielo': 'azul-cielo', 'Rosa': 'rosa',
  'Azul petróleo': 'azul-petroleo', 'Azul marino': 'azul-marino',
  'Gris': 'gris-oscuro', 'Verde oliva': 'verde-oliva',
  'Verde botella': 'verde-botella', 'Negro': 'negro',
};
const routes = ['/', '/personalizador', '/presupuesto', '/disenos', '/sudaderas-personalizadas', '/camisetas-personalizadas'];
const results = [];

async function responsivePages(page, engine) {
  for (const width of [320, 375, 390, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    for (const path of routes) {
      const response = await page.goto(origin + path);
      assert.ok([200, 304].includes(response.status()), path + ' HTTP ' + response.status());
      const heading = page.getByRole('heading', { level: 1 });
      await heading.waitFor();
      assert.equal(await heading.count(), 1, path);
      await page.evaluate(() => document.fonts.ready);
      // Let viewport-triggered Next link prefetches finish before the next hard navigation.
      await page.waitForLoadState('networkidle');
      const bounds = await page.evaluate(() => ({
        actual: document.documentElement.scrollWidth,
        available: document.documentElement.clientWidth,
      }));
      if (bounds.actual > bounds.available + 1) {
        const overflow = await page.locator('body *').evaluateAll(elements => elements
          .filter(el => el.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
          .slice(0, 12).map(el => [el.tagName, el.className, Math.round(el.getBoundingClientRect().right)]));
        assert.fail(JSON.stringify({engine, path, width, bounds, overflow}));
      }
      if ([390, 1440].includes(width) && ['/','/personalizador'].includes(path)) {
        await page.screenshot({ path: output + [engine, width, path.slice(1) || 'portada'].join('-') + '.png' });
      }
      results.push({ engine, width, path });
    }
  }
}

async function checkConfigurator(page, engine) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + '/personalizador');
  const view = page.getByRole('complementary', { name: 'Vista de la prenda' });
  const swatches = page.locator('[aria-label="Color de la prenda"] button');
  for (const [product, model] of [['Sudadera', '18500'], ['Camiseta', '2000']]) {
    await page.getByRole('button', { name: new RegExp(product + ' personalizada') }).click();
    const imagePaths = new Set();
    assert.equal(await swatches.count(), 9);
    for (const swatch of await swatches.all()) {
      const color = await swatch.getAttribute('aria-label');
      const file = colors[color] || (color === 'Gris oscuro' ? 'gris-oscuro' : undefined);
      assert.ok(file, color);
      await swatch.click();
      for (const side of ['Delante', 'Espalda']) {
        await view.getByRole('button', { name: side, exact: true }).click();
        const garment = view.getByRole('img', { name: new RegExp(model + ' · ' + color + ' · ' + side) });
        await garment.waitFor();
        await garment.evaluate(img => img.decode());
        const path = await garment.evaluate(img => new URL(img.currentSrc).pathname);
        assert.ok(path.includes('/storefront/'), path);
        if (model === '18500') {
          const prefix = side === 'Delante' ? 'frontal-lazo' : 'espalda';
          assert.ok(path.endsWith('sudadera-' + prefix + '-' + file + '.webp'), path);
        } else {
          const folder = file === 'gris-oscuro' ? 'gris' : file;
          assert.equal(path, '/products/camiseta/storefront/' + folder + '/' + (side === 'Delante' ? 'front' : 'back') + '.webp');
        }
        imagePaths.add(path);
      }
    }
    assert.equal(imagePaths.size, 18, product);
  }
  await page.getByRole('button', { name: /Sudadera personalizada/ }).click();
  await page.getByRole('button', { name: 'Azul marino', exact: true }).click();
  const steps = page.getByRole('list', { name: 'Pasos del personalizador' }).getByRole('button');
  await steps.nth(1).click();
  const wideName = 'WWWWWW ÁLVAREZ';
  for (const style of ['X con nombres', 'Número 10', 'Número 27']) {
    await page.getByRole('button', { name: style, exact: true }).click();
    await page.getByLabel('Nombre sobre el diseño').fill(wideName);
    await page.getByLabel('Año o promoción').fill('2027');
    await page.locator('textarea').fill('Ana\nLuis\nMaría José');
    const art = view.locator('.product-preview-artwork svg[role="img"]');
    await art.waitFor();
    assert.match(await art.getAttribute('aria-label'), /2027.*3 nombres/);
    const inside = await art.evaluate(svg => {
      const text = svg.querySelector('text');
      const box = text.getBBox();
      return box.x >= -1 && box.x + box.width <= svg.viewBox.baseVal.width + 1;
    });
    assert.ok(inside, engine + ' ' + style);
  }
  await page.getByLabel('Nombre sobre el diseño').fill('PROMOCIÓN');
  await page.locator('textarea').fill('Ana\nMarcos\nMarta\nLeo\nAlba\nHugo\nLucía\nBruno\nInés\nPablo\nNora\nDani');
  await view.getByRole('button', { name: /Ampliar/ }).click();
  const zoom = page.getByRole('dialog');
  await zoom.waitFor();
  const detailedPhoto = zoom.getByRole('img', { name: 'Gildan 18500 · Azul marino · Espalda' });
  await detailedPhoto.evaluate(img => img.decode());
  assert.ok((await detailedPhoto.evaluate(img => new URL(img.currentSrc).pathname)).includes('/definitive/'));
  const bounds = await zoom.locator('.product-preview-frame').boundingBox();
  assert.ok(Math.abs(bounds.width - bounds.height) < 2, JSON.stringify(bounds));
  await zoom.screenshot({ path: output + engine + '-espalda-27.png' });
  await zoom.getByRole('button', { name: 'Prenda entera' }).click();
  const full = await zoom.locator('.product-preview-frame').boundingBox();
  assert.ok(bounds.width > full.width * 1.5, 'El detalle amplía el estampado');
  await zoom.screenshot({ path: output + engine + '-sudadera-completa.png' });
  await page.keyboard.press('Escape');
  await zoom.waitFor({ state: 'hidden' });
  assert.equal(await view.getByRole('button', { name: /Ampliar/ }).evaluate(el => el === document.activeElement), true);
  await steps.nth(2).click();
  await page.getByRole('button', { name: 'Mi logo', exact: true }).click();
  const logo = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(5, 12, 85, 32);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.getByLabel('Logo del pecho').setInputFiles({ name: 'prueba.png', mimeType: 'image/png', buffer: Buffer.from(logo, 'base64') });
  await view.getByRole('img', { name: /Tu logo en el pecho/ }).waitFor();
  await view.screenshot({ path: output + engine + '-pecho-logo.png' });
  await steps.nth(3).click();
  await steps.nth(4).click();
  await page.getByRole('button', { name: /Guardar en este navegador/ }).click();
  await page.getByRole('button', { name: /Consultar esta idea/ }).click();
  await page.waitForURL('**/presupuesto*');
  await page.getByText(/Sudadera personalizada · Azul marino/).first().waitFor();
  const whatsapp = page.locator('main a[href*="wa.me"]');
  const message = new URL(await whatsapp.getAttribute('href')).searchParams.get('text');
  assert.match(message, /Azul marino/);
  assert.match(message, /Número 27/);
  assert.doesNotMatch(message, /PROMOCIÓN|Marcos|Bruno|data:image/i);
  assert.equal(await page.getByRole('button', { name: 'Enviar consulta' }).count(), 0);
}

for (const [engine, browserType] of Object.entries({ chromium, webkit })) {
  const browser = await browserType.launch();
  try {
    const page = await browser.newPage({ locale: 'es-ES', ignoreHTTPSErrors: true });
    const errors = [];
    const dataResponses = [];
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin === origin && url.searchParams.has('_rsc')) dataResponses.push(response.status());
    });
    page.on('pageerror', error => errors.push(error.message));
    await responsivePages(page, engine);
    await checkConfigurator(page, engine);
    assert.ok(dataResponses.some(status => status === 200), engine + ' must load same-origin Next page data');
    assert.deepEqual(errors, [], engine);
    console.log(engine + ': 42 combinaciones de página y ancho, 36 fotos, 3 diseños, zoom, logo y consulta.');
  } finally {
    await browser.close();
    await writeFile(output + 'anchos.json', JSON.stringify(results, null, 2));
  }
}
