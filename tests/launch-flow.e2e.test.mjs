import assert from "node:assert/strict";
import test from "node:test";
import { D1TestDatabase, R2TestBucket } from "./helpers/d1-test-database.mjs";

const workerPromise = import("../dist/server/index.js").then((m) => m.default);
const db = new D1TestDatabase(),
  bucket = new R2TestBucket();
const origin = "https://launch.example.invalid";
const runtime = {
  DB: db,
  BUCKET: bucket,
  APP_ENV: "test",
  APP_ORIGIN: origin,
  ENABLE_CONSULTATIONS: "true",
  ENABLE_DESIGN_SHARING: "true",
  ENABLE_GROUP_ORDERS: "false",
  LEGAL_OWNER: "Titular ficticio de pruebas",
  LEGAL_TAX_ID: "TEST",
  LEGAL_ADDRESS: "Dirección ficticia",
  TURNSTILE_SITE_KEY: "test-site-key",
  TURNSTILE_SECRET_KEY: "test-secret",
  ASSETS: { fetch: async () => new Response("", { status: 404 }) },
};
const nativeFetch = globalThis.fetch;
let botResult = {
  success: true,
  action: "consultation",
  hostname: "launch.example.invalid",
};
let providerStatus = 200,
  providerRequests = [];
globalThis.fetch = async (url, init) => {
  if (String(url).includes("/turnstile/v0/siteverify"))
    return Response.json(botResult);
  if (String(url) === "https://api.resend.com/emails") {
    providerRequests.push(init);
    return Response.json(
      providerStatus === 200
        ? { id: "provider-receipt" }
        : { error: "unavailable" },
      { status: providerStatus },
    );
  }
  return nativeFetch(url, init);
};
const design = {
  version: 2,
  productSlug: "sudadera-gildan-18500",
  color: "Azul cielo",
  printColor: "#ffffff",
  designStyle: "x",
  rendering: "live",
  name: "ANA",
  year: "2027",
  names: "Ana\nLuis",
  frontType: "name",
  frontText: "CLASE A",
  frontLogo: "",
  frontTechnique: "print",
  sleeveFlag: "none",
  sleeveDetail: "",
  sleeveTechnique: "print",
  quantity: 25,
};
const png =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
let client = 1;
async function request(
  path,
  { method = "GET", body, headers = {}, env = runtime } = {},
) {
  const worker = await workerPromise;
  const response = await worker.fetch(
    new Request(origin + path, {
      method,
      headers: {
        origin,
        "Content-Type": "application/json",
        "cf-connecting-ip": `192.0.2.${client++}`,
        ...headers,
      },
      ...(body !== undefined
        ? { body: typeof body === "string" ? body : JSON.stringify(body) }
        : {}),
    }),
    env,
    { waitUntil() {}, passThroughOnException() {} },
  );
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { response, data };
}
function consultation(overrides = {}) {
  return {
    requestKey: crypto.randomUUID(),
    name: "Consulta de prueba",
    email: "qa@example.invalid",
    quantity: null,
    design: null,
    privacyAccepted: true,
    turnstileToken: "test-token",
    ...overrides,
  };
}
async function scheduled() {
  const jobs = [];
  (await workerPromise).scheduled({}, runtime, {
    waitUntil(p) {
      jobs.push(p);
    },
  });
  await Promise.all(jobs);
}

test("launch gates require legal identity and persistent services; legacy payments remain disabled", async () => {
  let r = await request("/api/consultas");
  assert.equal(r.data.available, true);
  r = await request("/api/consultas", { env: { ...runtime, LEGAL_OWNER: "" } });
  assert.equal(r.data.available, false);
  r = await request("/api/consultas", {
    method: "POST",
    body: consultation(),
    env: { ...runtime, DB: undefined },
  });
  assert.equal(r.response.status, 503);
  assert.notEqual(r.data.received, true);
  for (const path of ["/api/pagos/iniciar", "/api/presupuestos"])
    assert.equal(
      (await request(path, { method: "POST", body: {} })).response.status,
      503,
    );
  r = await request("/api/admin/consultas", {
    headers: {
      "x-openai-user-email": "qa@example.invalid",
      "cf-access-authenticated-user-email": "qa@example.invalid",
    },
  });
  assert.equal(r.response.status, 403);
});
test("minimal consultation is durable, unknown quantity stays null, retries do not duplicate", async () => {
  const body = consultation({ design: { ...design }, quantity: null });
  const first = await request("/api/consultas", { method: "POST", body });
  assert.equal(first.response.status, 201);
  assert.equal(first.data.received, true);
  const row = db.query(
    "SELECT * FROM consultations WHERE id=?",
    first.data.reference,
  );
  assert.equal(row.quantity, null);
  assert.equal(JSON.parse(row.configuration_json).quantity, null);
  assert.equal(row.commercial_json, null);
  assert.equal(
    db.query(
      "SELECT status FROM notification_outbox WHERE consultation_id=?",
      row.id,
    ).status,
    "pending",
  );
  const second = await request("/api/consultas", { method: "POST", body });
  assert.equal(second.data.reference, first.data.reference);
  assert.equal(second.response.status, 200);
  assert.equal(
    db.query(
      "SELECT count(*) AS total FROM consultations WHERE request_key=?",
      body.requestKey,
    ).total,
    1,
  );
  assert.equal(
    (
      await request("/api/consultas", {
        method: "POST",
        body: { ...body, name: "Otra persona" },
      })
    ).response.status,
    409,
  );
});
test("cross-origin, honeypot, body limits and incorrect bot action cannot create receipts", async () => {
  const count = db.query("SELECT count(*) AS n FROM consultations").n;
  assert.equal(
    (
      await request("/api/consultas", {
        method: "POST",
        body: consultation(),
        headers: { origin: "https://evil.invalid" },
      })
    ).response.status,
    403,
  );
  assert.equal(
    (
      await request("/api/consultas", {
        method: "POST",
        body: consultation({ website: "spam" }),
      })
    ).response.status,
    400,
  );
  assert.equal(
    (
      await request("/api/consultas", {
        method: "POST",
        body: "x".repeat(420001),
      })
    ).response.status,
    413,
  );
  botResult = { success: true };
  assert.equal(
    (await request("/api/consultas", { method: "POST", body: consultation() }))
      .response.status,
    400,
  );
  botResult = {
    success: true,
    action: "consultation",
    hostname: "launch.example.invalid",
  };
  assert.equal(db.query("SELECT count(*) AS n FROM consultations").n, count);
});
test("database failure never produces a success; valid logo stays private and preserves names", async () => {
  const body = consultation({
    design: { ...design, frontType: "logo", frontLogo: png },
    quantity: 25,
  });
  const broken = {
    ...runtime,
    DB: {
      prepare: (sql) => db.prepare(sql),
      batch: async () => {
        throw new Error("simulated storage outage");
      },
    },
  };
  const fail = await request("/api/consultas", {
    method: "POST",
    body,
    env: broken,
  });
  assert.equal(fail.response.status, 503);
  assert.notEqual(fail.data.received, true);
  assert.equal(
    db.query(
      "SELECT id FROM consultations WHERE request_key=?",
      body.requestKey,
    ),
    undefined,
  );
  const ok = await request("/api/consultas", { method: "POST", body });
  assert.equal(ok.response.status, 201);
  const row = db.query(
    "SELECT * FROM consultations WHERE id=?",
    ok.data.reference,
  );
  assert.equal(JSON.parse(row.configuration_json).names, design.names);
  assert.equal(JSON.parse(row.configuration_json).frontLogo, "");
  assert.ok(bucket.objects.has(row.logo_key));
  assert.equal(
    (await request(`/api/admin/consultas/${row.id}/logo`)).response.status,
    403,
  );
});
test("discarded logos and cached chest texts never reach storage or a private link", async () => {
  const inactive = { ...design, frontType: "name", frontText: "A", frontLogo: png, frontTexts: { coordinates: "INACTIVO", name: "A" } };
  const sent = await request("/api/consultas", { method: "POST", body: consultation({design:inactive}) });
  assert.equal(sent.response.status, 201);
  const row = db.query("SELECT logo_key, configuration_json FROM consultations WHERE id=?", sent.data.reference);
  assert.ok(!row.logo_key);
  assert.doesNotMatch(row.configuration_json, /INACTIVO|data:image/);
  const shared = await request("/api/disenos-compartidos", { method: "POST", body: { design: inactive } });
  assert.equal(shared.response.status, 201);
  const snapshot = db.query("SELECT configuration_json FROM shared_designs WHERE token=?", shared.data.token);
  assert.doesNotMatch(snapshot.configuration_json, /INACTIVO|data:image/);
  const revoked = await request("/api/disenos-compartidos/" + shared.data.token, {
    method: "DELETE", body: { revokeKey: shared.data.revokeKey },
  });
  assert.equal(revoked.data.revoked, true);
});
test("shared copy is frozen, token-only, revocable and expires at seven days", async () => {
  const r = await request("/api/disenos-compartidos", {
    method: "POST",
    body: { design },
  });
  assert.equal(r.response.status, 201);
  assert.match(r.data.token, /^[a-f0-9]{64}$/);
  const { token, revokeKey } = r.data;
  const row = db.query("SELECT * FROM shared_designs WHERE token=?", token);
  assert.equal(row.expires_at - row.created_at, 7 * 86400000);
  assert.notEqual(row.revoke_hash, revokeKey);
  let read = await request(`/api/disenos-compartidos/${token}`);
  assert.equal(read.data.design.names, design.names);
  assert.equal(read.response.headers.get("referrer-policy"), "no-referrer");
  assert.match(read.response.headers.get("cache-control"), /no-store/);
  db.execute(
    "UPDATE products SET name='Changed catalog' WHERE slug=?",
    design.productSlug,
  );
  read = await request(`/api/disenos-compartidos/${token}`);
  assert.equal(read.data.product.name, "Sudadera personalizada");
  assert.equal(
    (
      await request(`/api/disenos-compartidos/${token}`, {
        method: "DELETE",
        body: null,
      })
    ).response.status,
    403,
  );
  assert.equal(
    (
      await request(`/api/disenos-compartidos/${token}`, {
        method: "DELETE",
        body: { revokeKey: "0".repeat(64) },
      })
    ).response.status,
    403,
  );
  assert.equal(
    (
      await request(`/api/disenos-compartidos/${token}`, {
        method: "DELETE",
        body: { revokeKey },
      })
    ).data.revoked,
    true,
  );
  assert.equal(
    (await request(`/api/disenos-compartidos/${token}`)).response.status,
    404,
  );
  const next = await request("/api/disenos-compartidos", {
    method: "POST",
    body: { design },
  });
  db.execute(
    "UPDATE shared_designs SET expires_at=? WHERE token=?",
    Date.now() - 1,
    next.data.token,
  );
  assert.equal(
    (await request(`/api/disenos-compartidos/${next.data.token}`)).response
      .status,
    404,
  );
  await scheduled();
  assert.equal(db.query("SELECT count(*) AS n FROM shared_designs").n, 0);
});
test("persistent share limits survive separate requests", async () => {
  const headers = { "cf-connecting-ip": "198.51.100.55" };
  for (let i = 0; i < 20; i++)
    assert.equal(
      (
        await request("/api/disenos-compartidos", {
          method: "POST",
          body: { design },
          headers,
        })
      ).response.status,
      201,
    );
  const r = await request("/api/disenos-compartidos", {
    method: "POST",
    body: { design },
    headers,
  });
  assert.equal(r.response.status, 429);
  assert.ok(r.response.headers.get("retry-after"));
});
test("notification retries have stable keys, single claims, bounded window and visible failure", async () => {
  Object.assign(runtime, {
    RESEND_API_KEY: "test-key",
    QUOTE_FROM_EMAIL: "qa@example.invalid",
    QUOTE_TO_EMAIL: "qa@example.invalid",
  });
  providerStatus = 503;
  await scheduled();
  let row = db.query("SELECT * FROM notification_outbox LIMIT 1");
  assert.equal(row.status, "pending");
  assert.equal(row.attempts, 1);
  assert.ok(row.first_attempt_at);
  const firstKey = providerRequests[0].headers["Idempotency-Key"];
  db.execute("UPDATE notification_outbox SET next_attempt_at=0");
  providerStatus = 200;
  await Promise.all([scheduled(), scheduled()]);
  row = db.query("SELECT * FROM notification_outbox WHERE id=?", firstKey);
  assert.equal(row.status, "sent");
  assert.equal(row.attempts, 2);
  assert.equal(
    providerRequests.filter((r) => r.headers["Idempotency-Key"] === firstKey)
      .length,
    2,
  );
  for (const sent of providerRequests) {
    assert.doesNotMatch(sent.body, /Consulta de prueba|qa@.*name|Ana\\nLuis/);
  }
  const count = providerRequests.length;
  await scheduled();
  assert.equal(providerRequests.length, count);
  db.execute(
    "UPDATE notification_outbox SET status='sending',next_attempt_at=0,lease_until=0,first_attempt_at=? WHERE id=?",
    Date.now() - 24 * 3600000,
    firstKey,
  );
  await scheduled();
  assert.equal(providerRequests.length, count);
  assert.equal(
    db.query("SELECT status FROM notification_outbox WHERE id=?", firstKey)
      .status,
    "failed",
  );
});
test.after(() => {
  globalThis.fetch = nativeFetch;
  db.close();
});
