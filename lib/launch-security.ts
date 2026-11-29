import { getSiteRuntimeEnv } from "./runtime-env";
import { secureJson } from "./request-security";
export async function digest(value: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export function opaqueToken() {
  return (
    crypto.randomUUID().replaceAll("-", "") +
    crypto.randomUUID().replaceAll("-", "")
  );
}
export const validToken = (token: string) => /^[a-f\d]{64}$/.test(token);
/** Atomic persistent limit across Worker isolates. CF sets the connecting address at the edge. */
export async function launchRateLimit(
  request: Request,
  scope: string,
  limit: number,
) {
  const DB = getSiteRuntimeEnv().DB;
  if (!DB)
    return secureJson({ error: "Servicio no disponible." }, { status: 503 });
  const hour = Math.floor(Date.now() / 3600000),
    expires = (hour + 1) * 3600000;
  const address = request.headers.get("cf-connecting-ip") || "unknown";
  const key = await digest(`${scope}:${hour}:${address}`);
  const result = await DB.prepare(
    "INSERT INTO launch_rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
  )
    .bind(key, expires)
    .first<{ count: number }>();
  return !result || result.count > limit
    ? secureJson(
        {
          error:
            "Has realizado demasiados intentos. Vuelve a probar más tarde.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil((expires - Date.now()) / 1000)),
          },
        },
      )
    : null;
}
/** Raster-only, bounded signature validation. Browser-generated logos are encoded without metadata. */
export function decodeLogo(
  data: string,
): { bytes: Uint8Array; type: string } | null {
  if (!data) return null;
  const match =
    /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if (!match || data.length > 350000)
    throw new Error("Logo no válido. Usa PNG, JPG o WebP.");
  const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
  const hex = Array.from(bytes.slice(0, 12))
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  const type = hex.startsWith("89504e470d0a1a0a")
    ? "image/png"
    : hex.startsWith("ffd8ff")
      ? "image/jpeg"
      : hex.startsWith("52494646") && hex.slice(16) === "57454250"
        ? "image/webp"
        : "";
  if (type !== match[1] || bytes.length < 32)
    throw new Error(
      "El contenido del logo no corresponde a una imagen permitida.",
    );
  const size = rasterDimensions(bytes, type);
  if (
    !size ||
    size.width < 1 ||
    size.height < 1 ||
    size.width > 4096 ||
    size.height > 4096 ||
    size.width * size.height > 4000000
  )
    throw new Error("Las dimensiones del logo no son válidas.");
  return { bytes, type };
}

/** Read dimensions before accepting a compressed raster; never decode unbounded pixels on the server. */
export function rasterDimensions(
  bytes: Uint8Array,
  type: string,
): { width: number; height: number } | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number, length: number) =>
    String.fromCharCode(...bytes.slice(at, at + length));
  if (type === "image/png" && bytes.length >= 33 && tag(12, 4) === "IHDR")
    return { width: v.getUint32(16), height: v.getUint32(20) };
  if (type === "image/jpeg") {
    let p = 2;
    while (p + 4 <= bytes.length) {
      if (bytes[p++] !== 255) return null;
      while (bytes[p] === 255) p++;
      const marker = bytes[p++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      const length = v.getUint16(p);
      if (length < 2 || p + length > bytes.length) return null;
      if (
        [
          0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd,
          0xce, 0xcf,
        ].includes(marker) &&
        length >= 8
      )
        return { width: v.getUint16(p + 5), height: v.getUint16(p + 3) };
      p += length;
    }
  }
  if (type === "image/webp" && v.getUint32(4, true) + 8 === bytes.length) {
    const chunk = tag(12, 4),
      u24 = (p: number) =>
        bytes[p] + (bytes[p + 1] << 8) + (bytes[p + 2] << 16);
    if (chunk === "VP8X" && bytes.length >= 30)
      return { width: u24(24) + 1, height: u24(27) + 1 };
    if (chunk === "VP8L" && bytes.length >= 25 && bytes[20] === 47)
      return {
        width: 1 + bytes[21] + ((bytes[22] & 63) << 8),
        height:
          1 + (bytes[22] >> 6) + (bytes[23] << 2) + ((bytes[24] & 15) << 10),
      };
    if (
      chunk === "VP8 " &&
      bytes.length >= 30 &&
      bytes[23] === 157 &&
      bytes[24] === 1 &&
      bytes[25] === 42
    )
      return {
        width: v.getUint16(26, true) & 16383,
        height: v.getUint16(28, true) & 16383,
      };
  }
  return null;
}
