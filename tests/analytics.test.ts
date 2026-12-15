import test from "node:test";
import assert from "node:assert/strict";
import { publicPage, recordPublicVisit, sanitizedProperties, trackProductEvent } from "../lib/analytics";
import { acquisitionSource } from "../lib/acquisition";
import { businessContactEvent, whatsappUrl } from "../lib/contact";
import { audiencePageList } from "../app/_content/audiences";

test("every public audience landing has a safe label, and private links are excluded", () => {
  for (const { slug } of audiencePageList) assert.equal(publicPage("/" + slug), slug);
  assert.equal(publicPage("/"), "home");
  assert.equal(publicPage("/disenos/"), "disenos");
  for (const path of ["/d/group-token", "/presupuesto/recibido", "/pedido/PRIVATE", "/admin", "/home"]) {
    assert.equal(publicPage(path), undefined);
  }
  assert.equal(acquisitionSource("", "https://www.google.es/search?q=personal"), "organic_search");
  assert.equal(acquisitionSource("", "https://google.es.example.com"), "direct_or_other");
  assert.equal(acquisitionSource("?gclid=example", "https://www.google.es/"), "direct_or_other");
});

test("only catalog values and bounded quantities can leave the page", () => {
  assert.deepEqual(sanitizedProperties({
    quantity: 25, color: "Granate", email: "demo@example.test", product_slug: "a-private-slug",
    page: "/d/secret", group_type: "Un nombre libre", step: 9, constructor: "private",
  }), { quantity: 25, color: "Granate" });
});

test("a share to a friend cannot be counted as a sales conversation", () => {
  assert.equal(businessContactEvent(new URL(whatsappUrl())), "contact_whatsapp_clicked");
  assert.equal(businessContactEvent(new URL("mailto:info@tusudaderaengrupo.es?subject=Private")), "contact_email_clicked");
  assert.equal(businessContactEvent(new URL("https://wa.me/?text=My-design")), null);
  assert.equal(businessContactEvent(new URL("https://wa.me/12345")), null);
  assert.equal(businessContactEvent(new URL("https://wa.me.example.org/34641228861")), null);
});

test("direct entry records one anonymous visit before editor and contact, without leaking the URL", async t => {
  const savedKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-only";
  const privacy = { doNotTrack: "1", globalPrivacyControl: false };
  const browser = {
    navigator: privacy, crypto: globalThis.crypto,
    location: { pathname: "/personalizador", search: "?utm_source=instagram&name=PERSONAL" },
  };
  t.after(() => {
    if (savedKey === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    else process.env.NEXT_PUBLIC_POSTHOG_KEY = savedKey;
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { referrer: "https://private.example.test" } });
  const requests: RequestInit[] = [];
  t.mock.method(globalThis, "fetch", async (_: string, options: RequestInit) => {
    requests.push(options);
    return new Response(null, { status: 200 });
  });
  recordPublicVisit();
  privacy.doNotTrack = "0";
  privacy.globalPrivacyControl = true;
  await trackProductEvent("personalizador_started");
  assert.equal(requests.length, 0);
  privacy.globalPrivacyControl = false;
  await trackProductEvent("personalizador_started");
  recordPublicVisit();
  await trackProductEvent("contact_whatsapp_clicked", { source: "consultation" });
  const data = requests.map(x => JSON.parse(String(x.body)));
  assert.deepEqual(data.map(x => x.event), ["site_visit", "instagram_visit", "personalizador_started", "contact_whatsapp_clicked"]);
  assert.equal(new Set(data.map(x => x.distinct_id)).size, 1);
  assert.equal(data[0].properties.page, "personalizador");
  assert.equal(data[0].properties.source, "instagram");
  assert.ok(requests.every(x => x.credentials === "omit" && x.referrerPolicy === "no-referrer"));
  assert.doesNotMatch(JSON.stringify(data), /PERSONAL|private\.example/);
});
