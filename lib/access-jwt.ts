/** Verify Cloudflare Access identity cryptographically, never trust an email header alone. */
const decoder = new TextDecoder();
function bytes(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}
export async function verifyAccessJwt(
  token: string,
  issuer: string,
  audience: string,
  keys?: JsonWebKey[],
  now = Date.now(),
): Promise<string | null> {
  try {
    if (
      !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) ||
      !audience ||
      token.length > 16000
    )
      return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(decoder.decode(bytes(parts[0]))) as {
      alg?: string;
      kid?: string;
    };
    const claims = JSON.parse(decoder.decode(bytes(parts[1]))) as {
      iss?: string;
      aud?: string[] | string;
      exp?: number;
      nbf?: number;
      iat?: number;
      email?: string;
      type?: string;
    };
    if (
      header.alg !== "RS256" ||
      !header.kid ||
      claims.iss !== issuer ||
      !Number.isFinite(claims.exp) ||
      claims.exp! <= now / 1000 ||
      (claims.nbf !== undefined && claims.nbf > now / 1000 + 30) ||
      (claims.iat !== undefined && claims.iat > now / 1000 + 30)
    )
      return null;
    if (
      !(Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(
        audience,
      ) ||
      typeof claims.email !== "string"
    )
      return null;
    if (!keys) {
      const response = await fetch(`${issuer}/cdn-cgi/access/certs`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return null;
      const jwks = (await response.json()) as { keys: JsonWebKey[] };
      keys = jwks.keys;
    }
    const jwk = keys.find(
      (k) =>
        (k as JsonWebKey & { kid?: string }).kid === header.kid &&
        k.kty === "RSA",
    );
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    if (
      !(await crypto.subtle.verify(
        "RSASSA-PKCS1-v1_5",
        key,
        bytes(parts[2]),
        new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
      ))
    )
      return null;
    return claims.email.trim().toLowerCase();
  } catch {
    return null;
  }
}
