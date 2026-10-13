import assert from "node:assert/strict";
import test from "node:test";
import { whatsappUrl, inquiryWhatsappUrl } from "../lib/contact";
import { acquisitionSource } from "../lib/acquisition";

test("WhatsApp encodes configuration without leaking extra form or order fields", () => {
  const configuration = {
    product: "Camiseta", model: "Modelo por confirmar", color: "Azul petróleo",
    quantity: 35, design: "Peña & año 27", printColor: "Rosa fosforito",
    front: "Nombre · DTF", sleeve: "Sin bandera",
    email: "private@example.test", phone: "600000000", privateToken: "secret-token",
  };
  const url = new URL(whatsappUrl(configuration));
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/34641228861");
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
  const text = url.searchParams.get("text")!;
  assert.ok(text.includes("Cantidad: 35"));
  assert.ok(text.includes("Peña & año 27"));
  assert.ok(text.includes("Azul petróleo"));
  for (const privateValue of [configuration.email, configuration.phone, configuration.privateToken]) {
    assert.equal(text.includes(privateValue), false);
  }
  assert.equal(new URL(whatsappUrl()).pathname, url.pathname);
});

test("undecided inquiries never invent a quantity or carry a different product's configuration", () => {
  const base = { product: "Por decidir", quantity: "", group: "Peña", date: "" };
  const message = new URL(inquiryWhatsappUrl(base)).searchParams.get("text")!;
  assert.match(message, /Cantidad aproximada: Por confirmar/);
  assert.match(message, /Prenda: Por decidir/);
  const configuration = { product: "Sudadera", model: "Gildan 18500", color: "Rosa", quantity: 25, design: "X", printColor: "Blanco", front: "Nombre", sleeve: "Sin manga" };
  const changed = new URL(inquiryWhatsappUrl({ ...base, product: "Camiseta", quantity: "30", configuration })).searchParams.get("text")!;
  assert.doesNotMatch(changed, /Gildan 18500|Rosa/);
  assert.match(changed, /Cantidad aproximada: 30/);
  const preserved = new URL(inquiryWhatsappUrl({ ...base, product: "Sudadera", configuration })).searchParams.get("text")!;
  assert.match(preserved, /Modelo: Gildan 18500/);
});

test("Instagram attribution accepts only the known source and hostname boundary", () => {
  assert.equal(acquisitionSource("?utm_source=instagram&email=private", ""), "instagram");
  assert.equal(acquisitionSource("", "https://l.instagram.com/"), "instagram");
  assert.equal(acquisitionSource("", "https://instagram.com.example.test/"), "direct_or_other");
  assert.equal(acquisitionSource("?utm_source=private@example.test", ""), "direct_or_other");
});
