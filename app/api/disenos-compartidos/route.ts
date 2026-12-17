import { activeDraft, readDraft, productForDraft } from "@/lib/design-draft";
import { readCatalog } from "@/lib/catalog-store";
import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import { sharingEnabled } from "@/lib/launch";
import {
  decodeLogo,
  digest,
  launchRateLimit,
  opaqueToken,
} from "@/lib/launch-security";
import {
  readJsonBody,
  rejectCrossOriginMutation,
  secureJson,
} from "@/lib/request-security";
export function GET() {
  return secureJson({ available: sharingEnabled() });
}

export async function POST(request: Request) {
  const origin = rejectCrossOriginMutation(request);
  if (origin) return origin;
  if (!sharingEnabled())
    return secureJson(
      {
        error:
          "Los enlaces compartidos aún no están disponibles aquí. Puedes guardar la idea en este navegador.",
      },
      { status: 503 },
    );
  try {
    const limited = await launchRateLimit(request, "share", 20);
    if (limited) return limited;
    const body = await readJsonBody<{ design?: unknown }>(request, 400000);
    if ("response" in body) return body.response;
    const parsed = readDraft(body.data?.design);
    const draft = parsed && activeDraft(parsed);
    if (!draft)
      return secureJson(
        { error: "La configuración no es válida." },
        { status: 400 },
      );
    try {
      decodeLogo(draft.frontLogo);
    } catch {
      return secureJson(
        { error: "El logo no es una imagen permitida." },
        { status: 400 },
      );
    }
    const product = productForDraft(draft, await readCatalog());
    if (
      !product ||
      !product.colors.some((c) => c.name === draft.color) ||
      !product.designs?.some(
        (d) =>
          d.active &&
          d.id === draft.designStyle &&
          d.products.includes(product.slug),
      )
    )
      return secureJson(
        {
          error:
            "La prenda, el color o el diseño ya no están disponibles. Revisa la selección.",
        },
        { status: 400 },
      );
    const token = opaqueToken(),
      revokeKey = opaqueToken(),
      now = Date.now();
    await getSiteRuntimeEnv()
      .DB!.prepare(
        "INSERT INTO shared_designs(token,revoke_hash,configuration_json,product_json,created_at,expires_at) VALUES(?,?,?,?,?,?)",
      )
      .bind(
        token,
        await digest(revokeKey),
        JSON.stringify(draft),
        JSON.stringify(product),
        now,
        now + 7 * 86400000,
      )
      .run();
    return secureJson(
      { token, revokeKey, expiresAt: now + 7 * 86400000 },
      { status: 201 },
    );
  } catch {
    return secureJson(
      { error: "No se ha podido guardar el enlace. Vuelve a intentarlo." },
      { status: 503 },
    );
  }
}
