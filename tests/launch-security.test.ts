import assert from "node:assert/strict";
import test from "node:test";
import { decodeLogo } from "../lib/launch-security";
import { DEFAULT_DRAFT, draftFromQuery } from "../lib/design-draft";
import { parseConsultation } from "../lib/consultations";
const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
test("logos require a bounded raster matching the declared type", () => {
  assert.equal(decodeLogo("data:image/png;base64," + png)?.type, "image/png");
  assert.throws(() => decodeLogo("data:image/jpeg;base64," + png));
  const huge = Buffer.from(png, "base64");
  huge.writeUInt32BE(999999, 16);
  assert.throws(
    () => decodeLogo("data:image/png;base64," + huge.toString("base64")),
    /dimensiones/,
  );
  assert.throws(() =>
    decodeLogo(
      "data:image/png;base64," +
        Buffer.from("<svg/>".repeat(10)).toString("base64"),
    ),
  );
});
test("legacy ink names and community flags retain their original meaning", () => {
  const d = draftFromQuery(
    new URLSearchParams({
      printColor: "Amarillo fosforito",
      sleeveFlag: "community",
      sleeveDetail: "Andalucía",
    }),
  );
  assert.equal(d.printColor, "#eaff00");
  assert.equal(d.sleeveFlag, "community");
  assert.equal(d.sleeveDetail, "Andalucía");
});
test("clearing quantity on the contact form overrides a known draft quantity", () => {
  const c = parseConsultation({
    name: "Ana",
    email: "ana@example.invalid",
    privacyAccepted: true,
    requestKey: crypto.randomUUID(),
    quantity: null,
    design: DEFAULT_DRAFT,
  });
  assert.equal(c.quantity, null);
  assert.equal(c.design?.quantity, null);
});
