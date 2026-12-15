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
const routes = ['/', '/personalizador', '/presupuesto', '/disenos', '/precios', '/sudaderas-fin-de-curso', '/sudaderas-personalizadas', '/camisetas-personalizadas'];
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
      if ([390, 1440].includes(width) && ['/', '/personalizador', '/precios', '/disenos'].includes(path)) {
        if (path === '/personalizador') {
          const preview = page.getByRole('complementary', { name: 'Vista de la prenda' });
          const visibleCanvas = await preview.locator('.product-preview-frame').evaluate(frame => {
            const box = frame.parentElement.getBoundingClientRect();
            return { top: box.top, bottom: box.bottom, height: box.height };
          });
          assert.ok(visibleCanvas.height > 0 && visibleCanvas.top >= 0 && visibleCanvas.bottom <= page.viewportSize().height + 1,
            'La prenda completa cabe en la primera pantalla: ' + JSON.stringify({ width, ...visibleCanvas }));
        }
        const screenshotName = path === '/precios' ? 'comparativa' : path.slice(1) || 'portada';
        await page.screenshot({ path: output + [engine, width, screenshotName].join('-') + '.png' });
        if (path === '/') {
          const hero = page.locator('section').filter({ has: heading }).first();
          await hero.screenshot({ path: output + [engine, width, 'hero'].join('-') + '.png' });
          await page.locator('#precios').screenshot({ path: output + [engine, width, 'precios'].join('-') + '.png' });
          await page.waitForLoadState('networkidle');
        }
      }
      results.push({ engine, width, path });
    }
  }
}

async function checkGroupPricing(page, width) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
  await page.goto(origin + '/');
  const hero = page.locator('section').filter({ has: page.getByRole('heading', { level: 1 }) }).first();
  const priceLink = hero.getByRole('link', { name: /Calcular precio/i });
  const linkBounds = await priceLink.boundingBox();
  assert.ok(linkBounds && linkBounds.y >= 0 && linkBounds.y + linkBounds.height <= page.viewportSize().height, 'Calcular precio visible en la primera pantalla a ' + width + ' px');
  await priceLink.click();
  await page.waitForURL(url => url.hash === '#precios');
  const prices = page.getByRole('region', { name: /Calculad el precio de vuestro grupo/i });
  const garments = prices.getByRole('group', { name: 'Prenda', exact: true });
  const quantity = prices.getByRole('spinbutton', { name: 'Cantidad exacta' });
  const slider = prices.getByRole('slider', { name: 'Ajustar cantidad de prendas' });
  const result = prices.getByRole('status');
  const customize = prices.getByRole('link', { name: 'Personalizar esta prenda' });
  const money = (amount) => amount.toLocaleString('es-ES', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
  async function checkPrice(units, tier, unitPrice) {
    assert.equal(await quantity.inputValue(), String(units));
    assert.equal(await slider.inputValue(), String(Math.min(units, 100)));
    await result.getByText('Tramo de ' + tier + ' prendas', { exact: true }).waitFor();
    if (unitPrice === null) {
      await result.getByText('A consultar', { exact: true }).waitFor();
      assert.doesNotMatch(await result.innerText(), /€/);
    } else {
      await result.getByText(money(unitPrice) + ' / unidad', { exact: true }).waitFor();
      await result.getByText(money(units * unitPrice) + ' en total · IVA incluido', { exact: true }).waitFor();
    }
  }
  await checkPrice(25, '21–30', 26);
  for (const [units, tier, unitPrice] of [[4, '1–4', null], [10, '5–10', 30], [11, '11–20', 28], [99, '76–99', 22], [100, '100+', null]]) {
    await quantity.fill(String(units));
    await checkPrice(units, tier, unitPrice);
  }
  await quantity.fill('');
  assert.equal(await quantity.getAttribute('aria-invalid'), 'true');
  assert.equal(await customize.count(), 0);
  await quantity.fill('30');
  await garments.getByRole('button', { name: /Camiseta personalizada/ }).click();
  await checkPrice(30, '21–30', 11);
  await slider.press('ArrowRight');
  await checkPrice(31, '31–40', 9.5);
  const target = new URL(await customize.getAttribute('href'), origin);
  assert.equal(target.pathname, '/personalizador');
  assert.equal(target.searchParams.get('productSlug'), 'camiseta-personalizada');
  assert.equal(target.searchParams.get('quantity'), '31');
  await customize.click();
  await page.waitForURL(url => url.pathname === '/personalizador');
  await page.getByRole('button', { name: /Camiseta personalizada/, pressed: true }).waitFor();
  const steps = page.getByRole('list', { name: 'Pasos del personalizador' }).getByRole('button');
  await steps.nth(3).click();
  assert.equal(await page.getByRole('spinbutton', { name: 'Cantidad aproximada' }).inputValue(), '31');
  await page.getByText(/294,50\s*€ en total · IVA incluido/).first().waitFor();
  await steps.nth(1).click();
  await page.getByRole('button', { name: 'Número 27', exact: true }).click();
  await page.getByLabel('Nombre sobre el diseño').fill('CLASE');
  await page.locator('textarea').fill('Ana\nLuis');
  await page.getByRole('button', { name: /Cambiar Prenda y color/ }).click();
  await page.getByRole('button', { name: 'Verde botella', exact: true }).click();
  await page.getByRole('button', { name: /Volver a Espalda/ }).click();
  assert.equal(await page.locator('textarea').inputValue(), 'Ana\nLuis');
  assert.equal(await page.getByLabel('Nombre sobre el diseño').inputValue(), 'CLASE');
  await steps.nth(4).click();
  const pair = page.getByRole('group', { name: 'Ambas caras de tu diseño' });
  for (const side of ['Delante', 'Espalda']) {
    await pair.getByRole('img', { name: new RegExp('Verde botella · ' + side) }).waitFor();
  }
  const prepared = new URL(await page.getByRole('link', { name: /Preparar WhatsApp/ }).getAttribute('href')).searchParams.get('text');
  assert.match(prepared, /Cantidad aproximada: 31/);
  assert.match(prepared, /Verde botella/);
  assert.match(prepared, /Número 27/);
  assert.doesNotMatch(prepared, /Ana|Luis|CLASE/);
  await page.getByRole('button', { name: /Pedir presupuesto/ }).click();
  await page.waitForURL('**/presupuesto*');
  await page.getByText(/Camiseta personalizada · Verde botella · 31 unidades/).first().waitFor();
  assert.equal(new URL(await page.locator('main a[href*="wa.me"]').getAttribute('href')).searchParams.get('text'), prepared);
  await page.waitForLoadState('networkidle');
}

async function checkInspiration(page, width) {
  await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(origin);
  const stage = page.getByRole('group', { name: 'Ejemplos de personalización' });
  const frontCard = stage.getByRole('link', { name: /con nombre en el pecho/ });
  const cardShift = () => frontCard.evaluate(el => getComputedStyle(el).translate);
  const initialShift = await cardShift();
  const frontCenter = () => frontCard.evaluate(el => {
    const box = el.getBoundingClientRect();
    return box.left + box.width / 2;
  });
  const initialCenter = await frontCenter();
  await page.evaluate(() => window.scrollBy({ top: 220, behavior: 'instant' }));
  await page.waitForFunction(el => parseFloat(el.style.getPropertyValue('--spread')) > 0, await stage.elementHandle());
  assert.notEqual(await cardShift(), initialShift, 'El frontal descubre la espalda al bajar');
  if (width === 390) {
    const box = await stage.boundingBox();
    assert.ok(await frontCenter() - initialCenter >= box.width * .18, 'El primer gesto en móvil debe separar claramente las prendas');
    assert.ok(box.y >= 0 && box.y + box.height <= page.viewportSize().height, 'Las dos prendas siguen en pantalla');
  }
  const story = page.getByRole('region', { name: 'Un diseño por delante y por detrás' });
  await story.evaluate(el => window.scrollTo({ top: el.offsetTop - 60, behavior: 'instant' }));
  const controls = story.getByRole('group', { name: 'Cara del ejemplo' });
  await controls.getByRole('button', { name: 'Delante', pressed: true }).waitFor();
  await story.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top + innerHeight * .2, behavior: 'instant' }));
  await controls.getByRole('button', { name: 'Espalda', pressed: true }).waitFor();
  await controls.getByRole('button', { name: 'Delante' }).click();
  // Cross the automatic threshold in both directions after choosing by hand.
  await story.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - 60, behavior: 'instant' }));
  await controls.getByRole('button', { name: 'Delante', pressed: true }).waitFor();
  await story.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top + innerHeight * .2, behavior: 'instant' }));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await controls.getByRole('button', { name: 'Delante' }).getAttribute('aria-pressed'), 'true');
  const link = story.getByRole('link', { name: /Probar este diseño/ });
  assert.equal(new URL(await link.getAttribute('href'), origin).searchParams.get('side'), 'front');
  await link.click();
  const view = page.getByRole('complementary', { name: 'Vista de la prenda' });
  await view.getByRole('img', { name: /Azul marino · Delante/ }).waitFor();
  await view.getByRole('button', { name: 'Espalda' }).click();
  await view.getByRole('img', { name: /Nombre sobre el diseño: PROMO/ }).waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(origin);
  assert.equal(await cardShift(), 'none');
  await controls.getByRole('button', { name: 'Espalda' }).focus();
  await page.keyboard.press('Enter');
  await controls.getByRole('button', { name: 'Espalda', pressed: true }).waitFor();
  assert.equal(await story.getByRole('figure').count(), 1);
  assert.equal(await story.locator('figure[data-current="true"]').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

async function checkConsultationRetry(page) {
  const api = origin + '/api/consultas';
  const requests = [];
  // Isolate the browser flow from external services. Live verification belongs on private staging.
  await page.route('https://challenges.cloudflare.com/turnstile/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.turnstile = {
      render(element, options) { this.complete = () => options.callback('browser-fixture'); this.complete(); return 'fixture'; },
      reset() { queueMicrotask(this.complete); }, remove() {}
    };`,
  }));
  await page.route(api, async route => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: { available: true, uploadsAvailable: true, siteKey: 'fixture' } });
    }
    requests.push(route.request().postDataJSON());
    return requests.length === 1
      ? route.fulfill({ status: 503, json: { error: 'Recepción temporalmente interrumpida.' } })
      : route.fulfill({ json: { received: true, reference: 'TSG-QA-LOCAL' } });
  });
  try {
    await page.goto(origin + '/presupuesto?productSlug=camiseta-personalizada&color=Verde+oliva&quantity=31');
    await page.getByLabel(/Tu nombre/).fill('Prueba local');
    await page.locator('input[name=email]').fill('prueba@example.invalid');
    await page.locator('input[name=privacyAccepted]').check();
    const submit = page.getByRole('button', { name: 'Enviar consulta' });
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Recepción temporalmente interrumpida.' }).waitFor();
    const fallback = page.locator('form a[href*="wa.me"]');
    const message = new URL(await fallback.getAttribute('href')).searchParams.get('text');
    assert.match(message, /Verde oliva/);
    assert.match(message, /Cantidad aproximada: 31/);
    assert.doesNotMatch(message, /prueba@example.invalid|Prueba local/i);
    await submit.click();
    await page.getByText('TSG-QA-LOCAL', { exact: false }).first().waitFor();
    assert.equal(requests.length, 2);
    assert.equal(requests[0].requestKey, requests[1].requestKey);
  } finally {
    await page.unroute(api);
    await page.unroute('https://challenges.cloudflare.com/turnstile/**');
  }
}

async function checkDesignEntry(page) {
  await page.goto(origin + '/disenos');
  await page.getByRole('link', { name: /Probar Número 27 en camiseta personalizada/i }).click();
  await page.waitForURL(url => url.pathname === '/personalizador');
  const steps = page.getByRole('list', { name: 'Pasos del personalizador' }).getByRole('button');
  await page.getByRole('button', { name: 'Número 27', exact: true, pressed: true }).waitFor();
  await steps.nth(0).click();
  await page.getByRole('button', { name: /Camiseta personalizada/, pressed: true }).waitFor();
  await steps.nth(1).click();
  await page.getByRole('button', { name: 'Número 27', exact: true, pressed: true }).waitFor();
}

async function checkPriceInquiry(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + '/camisetas-personalizadas');
  const menu = page.locator('header details');
  await menu.locator('summary').click();
  await menu.getByRole('link', { name: 'Diseños' }).focus();
  await page.keyboard.press('Escape');
  assert.equal(await menu.evaluate(el => !el.open && el.querySelector('summary') === document.activeElement), true);
  await menu.locator('summary').click();
  await page.mouse.click(4, 12);
  assert.equal(await menu.evaluate(el => el.open), false);
  await page.getByRole('link', { name: 'Calcular precio del grupo' }).click();
  const prices = page.locator('#precios');
  await prices.getByRole('button', { name: /Camiseta personalizada/, pressed: true }).waitFor();
  await prices.getByRole('spinbutton').fill('120');
  await prices.getByRole('link', { name: /Pedir presupuesto/ }).click();
  await page.waitForURL(url => url.pathname === '/presupuesto' && url.searchParams.get('quantity') === '120');
  await page.waitForLoadState('networkidle');
  const inquiry = page.getByRole('region', { name: 'Consultar con el equipo' });
  await page.waitForFunction(() => document.querySelector('main input[type=number]')?.value === '120');
  const quantity = inquiry.getByRole('spinbutton');
  await quantity.fill('0');
  await inquiry.getByRole('alert').waitFor();
  assert.equal(await inquiry.getByRole('link', { name: /WhatsApp/ }).count(), 0);
  await quantity.fill('125');
  await inquiry.getByLabel('Nombre del grupo').fill('Peña A & B');
  const whatsapp = new URL(await inquiry.locator('a[href*="wa.me"]').getAttribute('href'));
  const mailto = new URL(await inquiry.locator('a[href^="mailto:"]').getAttribute('href'));
  const message = whatsapp.searchParams.get('text');
  assert.equal(mailto.searchParams.get('body'), message);
  assert.match(message, /Prenda: Camiseta personalizada/);
  assert.match(message, /Cantidad aproximada: 125/);
  assert.match(message, /Peña A & B/);
  assert.doesNotMatch(message, /Color:|Espalda:|Delante:/, 'Una consulta de precio no debe inventar un diseño');
  await page.getByRole('link', { name: /Calcular precio con IVA/ }).click();
  await prices.getByRole('button', { name: /Camiseta personalizada/, pressed: true }).waitFor();
  assert.equal(await prices.getByRole('spinbutton').inputValue(), '125');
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
  const names = 'Ana\nMarcos\nMarta\nLeo\nAlba\nHugo\nLucía\nBruno\nInés\nPablo\nNora\nDani';
  await page.locator('textarea').fill(names);
  const mobileZoom = page.getByRole('region', { name: 'Precio del grupo' }).getByRole('button', { name: 'Ver prenda', exact: true });
  const buttonBounds = await mobileZoom.boundingBox();
  assert.ok(buttonBounds && buttonBounds.y >= 0 && buttonBounds.y + buttonBounds.height <= page.viewportSize().height, 'Ver prenda sigue visible mientras se introducen nombres');
  await mobileZoom.click();
  const zoom = page.getByRole('dialog');
  await zoom.getByRole('img', { name: 'Gildan 18500 · Azul marino · Espalda' }).waitFor();
  await page.keyboard.press('Escape');
  await zoom.waitFor({ state: 'hidden' });
  // WebKit can hide the dialog one frame before dispatching its close event.
  await page.waitForFunction(el => el === document.activeElement, await mobileZoom.elementHandle(), { timeout: 1500 });
  assert.equal(await page.locator('textarea').inputValue(), names);
  await view.getByRole('button', { name: /Ampliar/ }).click();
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
  const enlarge = view.getByRole('button', { name: /Ampliar/ });
  await page.waitForFunction(el => el === document.activeElement, await enlarge.elementHandle(), { timeout: 1500 });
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
  await page.getByRole('button', { name: /Pedir presupuesto/ }).click();
  await page.waitForURL('**/presupuesto*');
  await page.getByText(/Sudadera personalizada · Azul marino/).first().waitFor();
  const whatsapp = page.locator('main a[href*="wa.me"]');
  const message = new URL(await whatsapp.getAttribute('href')).searchParams.get('text');
  assert.match(message, /Azul marino/);
  assert.match(message, /Número 27/);
  assert.doesNotMatch(message, /PROMOCIÓN|Marcos|Bruno|data:image/i);
  assert.equal(await page.getByRole('button', { name: 'Enviar consulta' }).count(), 0);
  const saved = await page.evaluate(() => localStorage.getItem('tsg.design.v2'));
  assert.ok(saved);
  await page.getByLabel('Cantidad aproximada').fill('37');
  await page.getByRole('link', { name: 'Modificar idea' }).click();
  await page.waitForURL(url => url.searchParams.get('edit') === 'consulta');
  await page.getByRole('region', { name: 'Precio del grupo' }).getByText(/37 prendas/).waitFor();
  await view.getByRole('img', { name: /Azul marino · Espalda/ }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('tsg.design.v2')), saved);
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
    for (const width of [390, 1440]) {
      await checkInspiration(page, width);
      await checkGroupPricing(page, width);
    }
    await checkDesignEntry(page);
    await checkPriceInquiry(page);
    await checkConfigurator(page, engine);
    await checkConsultationRetry(page);
    assert.ok(dataResponses.some(status => status === 200), engine + ' must load same-origin Next page data');
    assert.deepEqual(errors, [], engine);
    console.log(engine + ': ' + (routes.length * 7) + ' combinaciones de página y ancho, precios, selección desde la galería, 36 fotos, 3 diseños, zoom, logo y consulta.');
  } finally {
    await browser.close();
    await writeFile(output + 'anchos.json', JSON.stringify(results, null, 2));
  }
}
