import assert from "node:assert/strict";
import test from "node:test";
import { verifyAccessJwt } from "../lib/access-jwt";
const issuer = "https://tsg-test.cloudflareaccess.com";
test("Access checks signature, issuer, audience, expiration and rejects algorithm substitution", async () => {
  const pair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const jwk = {
      ...(await crypto.subtle.exportKey("jwk", pair.publicKey)),
      kid: "test-key",
    },
    now = Date.now();
  const b64 = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  async function jwt(patch: Record<string, unknown> = {}, alg = "RS256") {
    const h = b64({ alg, kid: "test-key" }),
      p = b64({
        iss: issuer,
        aud: ["application"],
        email: "ADMIN@EXAMPLE.INVALID",
        iat: Math.floor(now / 1000),
        exp: Math.floor(now / 1000) + 60,
        ...patch,
      });
    const sig = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      pair.privateKey,
      new TextEncoder().encode(`${h}.${p}`),
    );
    return `${h}.${p}.${Buffer.from(sig).toString("base64url")}`;
  }
  assert.equal(
    await verifyAccessJwt(await jwt(), issuer, "application", [jwk], now),
    "admin@example.invalid",
  );
  for (const patch of [
    { iss: "https://evil.example" },
    { aud: ["wrong"] },
    { exp: Math.floor(now / 1000) - 1 },
    { email: null },
    { nbf: Math.floor(now / 1000) + 600 },
  ])
    assert.equal(
      await verifyAccessJwt(
        await jwt(patch),
        issuer,
        "application",
        [jwk],
        now,
      ),
      null,
    );
  assert.equal(
    await verifyAccessJwt(
      await jwt({}, "none"),
      issuer,
      "application",
      [jwk],
      now,
    ),
    null,
  );
  const token = await jwt();
  assert.equal(
    await verifyAccessJwt(
      token.slice(0, -10) + "AAAAAAAAAA",
      issuer,
      "application",
      [jwk],
      now,
    ),
    null,
  );
});
