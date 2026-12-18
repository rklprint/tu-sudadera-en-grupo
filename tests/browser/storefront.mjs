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
    hostname: '127.0.0.1', port: Number(process.env.QA_PORT || 4173), path: incoming.url,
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
const output = process.env.QA_OUTPUT || 'outputs/qa/';
const colors = {
  'Granate': 'granate', 'Azul cielo': 'azul-cielo', 'Rosa': 'rosa',
  'Azul petróleo': 'azul-petroleo', 'Azul marino': 'azul-marino',
  'Gris': 'gris-oscuro', 'Verde oliva': 'verde-oliva',
  'Verde botella': 'verde-botella', 'Negro': 'negro',
};
const routes = ['/', '/personalizador', '/presupuesto', '/disenos', '/precios', '/sudaderas-fin-de-curso', '/sudaderas-personalizadas', '/camisetas-personalizadas'];
const results = [];

async function responsivePages(page, engine) {
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920]) {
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
  // Each size starts as a new group. Other checks in this file share a browser tab.
  await page.evaluate(() => sessionStorage.removeItem('tsg.studio.session.v1'));
  await page.goto(origin);
  const hero = page.locator('#inicio');
  const stage = hero.getByRole('group', { name: 'Ejemplos de personalización' });
  await hero.getByRole('button', { name: 'Pausar presentación' }).click();
  const alternate = stage.getByRole('button', { name: /Probar otra sudadera/ });
  const shift = () => alternate.evaluate(el => getComputedStyle(el.parentElement).translate);
  const initialShift = await shift();
  await page.evaluate(() => window.scrollBy({ top: 220, behavior: 'instant' }));
  await page.waitForFunction(el => parseFloat(el.style.getPropertyValue('--spread')) > 0, await stage.elementHandle());
  await page.waitForFunction(([el, start]) => getComputedStyle(el.parentElement).translate !== start, [await alternate.elementHandle(), initialShift]);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await hero.getByRole('button', { name: 'Granate', exact: true }).click();
  await hero.getByRole('button', { name: 'Girar para ver el pecho' }).click();
  const link = hero.getByRole('link', { name: /Probar este diseño/ });
  const choice = new URL(await link.getAttribute('href'), origin);
  assert.equal(choice.searchParams.get('side'), 'front');
  assert.equal(choice.searchParams.get('color'), 'Granate');
  assert.equal(choice.searchParams.get('designStyle'), 'number27');
  await hero.getByRole('combobox', { name: 'Más colores' }).selectOption({ label: 'Rosa' });
  const ink = new URL(await link.getAttribute('href'), origin).searchParams.get('printColor');
  assert.equal(ink, '#17191d');
  await link.click();
  await page.waitForURL(url => url.pathname === '/personalizador');
  const preview = page.getByRole('complementary', { name: 'Vista de la prenda' });
  await preview.getByRole('img', { name: /Rosa · Delante/ }).waitFor();
  await preview.getByRole('button', { name: 'Espalda', exact: true }).click();
  await preview.locator('svg[data-example]').waitFor();
  await page.goto(origin);
  const story = page.locator('#como-funciona');
  const scene = async index => {
    await story.getByRole('button', { name: new RegExp('^Escena ' + index) }).click();
    await page.waitForFunction(i => document.querySelector('#como-funciona').dataset.step === String(i), index);
    // Let the new message reach its final position before a focus() can cause
    // WebKit to scroll an input that is still behind the chat header.
    await story.evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.all(el.getAnimations({subtree:true})
        .filter(a => a.effect?.getTiming().iterations !== Infinity)
        .map(a => a.finished.catch(() => {})));
    });
    assert.equal(await story.locator('article:visible').count(), 1);
  };
  await story.evaluate(el => el.scrollIntoView());
  await scene(1);
  await scene(2);
  await story.getByRole('button', { name: 'Verde botella', exact: true }).click();
  await scene(3);
  const amount = story.getByRole('spinbutton');
  assert.equal(await amount.inputValue(), '35');
  await amount.fill('30');
  assert.match(await story.getByRole('status').innerText(), /780\s*€/);
  await story.getByRole('button', { name: 'Añadir una prenda' }).click();
  assert.match(await story.getByRole('status').innerText(), /775\s*€/);
  await scene(4);
  await scene(3);
  assert.equal(await amount.inputValue(), '31');
  await scene(2);
  await story.getByRole('button', { name: 'Verde botella', exact: true, pressed: true }).waitFor();
  await scene(1);
  await story.getByRole('link', { name: 'Saltar historia ↓' }).click();
  await page.waitForURL(url => url.hash === '#inspiracion');
  assert.equal(await page.locator('#group-price-quantity').inputValue(), '31');
  await hero.getByRole('button', { name: 'Verde botella', exact: true, pressed: true }).waitFor();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => Array.from(document.querySelectorAll('#como-funciona article'))
    .every(node => getComputedStyle(node).visibility === 'visible'));
  assert.equal(await story.locator('article:visible').count(), 4);
  assert.equal(await shift(), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => sessionStorage.removeItem('tsg.studio.session.v1'));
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
        const folder = file === 'gris-oscuro' ? 'gris' : file;
        const prefix = '/products/v2/' + model + '/' + folder + '/' + (side === 'Delante' ? 'front' : 'back');
        assert.ok([prefix + '-800.webp', prefix + '-1200.webp'].includes(path), path);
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
    await view.locator('.product-preview-stack[aria-busy="false"]').first().waitFor();
    const art = view.locator('.product-preview-frame:not([data-outgoing]) .product-preview-artwork svg[role="img"]');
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
  await page.locator('textarea').fill(names + '\nLucía');
  await page.getByText(/Posibles duplicados.*Lucía/).waitFor();
  await page.getByRole('button', { name: 'Encuentra tu nombre' }).click();
  const loupe = page.getByRole('dialog');
  await loupe.getByRole('searchbox').fill('lucia');
  await loupe.getByText('2 coincidencias').waitFor();
  assert.equal(await loupe.locator('svg tspan[class]').count(), 2);
  await loupe.getByRole('button', { name: 'Cerrar' }).click();
  await loupe.waitFor({ state: 'hidden' });
  await page.locator('textarea').fill(names);
  for (const action of ['Cancelar', 'Elegir Granate']) {
    await view.getByRole('button', { name: 'Comparar colores' }).click();
    const compare = page.getByRole('dialog', { name: 'Comparar colores' });
    await compare.getByRole('button', { name: 'B', exact: true }).click();
    await compare.getByRole('img', { name: /Granate · Espalda/ }).waitFor();
    await compare.getByRole('img', { name: /PROMOCIÓN.*12 nombres/ }).waitFor();
    await compare.getByRole('button', { name: action, exact: true }).click();
    await compare.waitFor({ state: 'hidden' });
    await view.getByRole('img', { name: action === 'Cancelar' ? /Azul marino · Espalda/ : /Granate · Espalda/ }).waitFor();
    assert.equal(await page.locator('textarea').inputValue(), names);
  }
  await view.getByRole('button', { name: 'Comparar colores' }).click();
  await loupe.getByRole('button', { name: 'B', exact: true }).click();
  await loupe.getByRole('button', { name: 'Elegir Azul marino' }).click();
  await loupe.waitFor({ state: 'hidden' });
  await view.getByRole('img', { name: /Azul marino · Espalda/ }).waitFor();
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
  const settleZoom = () => zoom.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.all(el.getAnimations({subtree:true})
      .filter(anim => anim.effect?.getTiming().iterations !== Infinity)
      .map(anim => anim.finished.catch(() => {})));
  });
  await settleZoom();
  assert.equal(await detailedPhoto.evaluate(img => new URL(img.currentSrc).pathname), '/products/v2/18500/azul-marino/back-2000.webp');
  const bounds = await zoom.locator('.product-preview-frame').boundingBox();
  assert.ok(Math.abs(bounds.width - bounds.height) < 2, JSON.stringify(bounds));
  await zoom.screenshot({ path: output + engine + '-espalda-27.png' });
  await zoom.getByRole('button', { name: 'Prenda entera' }).click();
  await settleZoom();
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
  await page.getByRole('button', { name: 'Nombre / texto', exact: true }).click();
  assert.equal(await view.getByRole('img', { name: /Tu logo en el pecho/ }).count(), 0);
  await page.getByLabel('Texto del pecho').fill('GRUPO');
  await page.getByText('Personalizar la manga').click();
  await page.getByRole('combobox', { name: 'Detalle' }).selectOption('spain');
  await page.getByRole('button', { name: 'Ver detalle de manga' }).click();
  await zoom.getByRole('img', { name: /Bandera de España/ }).waitFor();
  await zoom.getByRole('button', { name: 'Cerrar' }).click();
  await zoom.waitFor({ state: 'hidden' });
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
  assert.equal(JSON.parse(saved).design.frontLogo, '');
  assert.equal(JSON.parse(saved).design.sleeveFlag, 'spain');
  await page.getByLabel('Cantidad aproximada').fill('37');
  await page.getByRole('link', { name: 'Modificar idea' }).click();
  await page.waitForURL(url => url.searchParams.get('edit') === 'consulta');
  await page.getByRole('region', { name: 'Precio del grupo' }).getByText(/37 prendas/).waitFor();
  await view.getByRole('img', { name: /Azul marino · Espalda/ }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('tsg.design.v2')), saved);
}

for (const [engine, browserType] of Object.entries({ chromium, webkit })) {
  const browser = await browserType.launch(engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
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
    console.log(engine + ': ' + results.filter(test => test.engine === engine).length + ' combinaciones de página y ancho, precios, selección desde la galería, 36 fotos, 3 diseños, zoom, logo y consulta.');
  } finally {
    await browser.close();
    await writeFile(output + 'anchos.json', JSON.stringify(results, null, 2));
  }
}
