import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import { consultationsEnabled } from "@/lib/launch";
import {
  parseConsultation,
  CONSULTATION_PRIVACY_VERSION,
} from "@/lib/consultations";
import { decodeLogo, digest, launchRateLimit } from "@/lib/launch-security";
import {
  readJsonBody,
  rejectCrossOriginMutation,
  secureJson,
  verifyTurnstile,
} from "@/lib/request-security";
import { readCatalog } from "@/lib/catalog-store";
import { productForDraft, selectionForDraft } from "@/lib/design-draft";
import { createCommercialSnapshot } from "@/lib/commercial";
import { trackServerProductEvent } from "@/lib/analytics";
export async function GET() {
  let available = consultationsEnabled();
  if (available)
    try {
      await getSiteRuntimeEnv()
        .DB!.prepare("SELECT id FROM consultations LIMIT 1")
        .first();
    } catch {
      available = false;
    }
  return secureJson({
    available,
    uploadsAvailable: available && Boolean(getSiteRuntimeEnv().BUCKET),
    siteKey: available ? getSiteRuntimeEnv().TURNSTILE_SITE_KEY : null,
  });
}
export async function POST(request: Request) {
  const origin = rejectCrossOriginMutation(request);
  if (origin) return origin;
  if (!consultationsEnabled())
    return secureJson(
      {
        error:
          "La recepción de consultas no está disponible aquí. Escríbenos por WhatsApp o email.",
      },
      { status: 503 },
    );
  const env = getSiteRuntimeEnv(),
    DB = env.DB!;
  let logoKey: string | null = null,
    persisted = false,
    writeAttempted = false;
  try {
    const limited = await launchRateLimit(request, "consultation", 10);
    if (limited) return limited;
    const body = await readJsonBody<unknown>(request, 420000);
    if ("response" in body) return body.response;
    let input;
    try {
      input = parseConsultation(body.data);
    } catch (e) {
      return secureJson(
        { error: e instanceof Error ? e.message : "Datos no válidos." },
        { status: 400 },
      );
    }
    if (input.website)
      return secureJson(
        { error: "No se ha podido registrar la consulta." },
        { status: 400 },
      );
    const { turnstileToken, website, ...stableInput } = input;
    void website;
    const hash = await digest(JSON.stringify(stableInput));
    const existing = await DB.prepare(
      "SELECT id,request_hash FROM consultations WHERE request_key=?",
    )
      .bind(input.requestKey)
      .first<{ id: string; request_hash: string }>();
    if (existing)
      return existing.request_hash === hash
        ? secureJson({ reference: existing.id, received: true })
        : secureJson(
            {
              error:
                "La solicitud anterior ya fue recibida. Recarga para crear otra consulta.",
            },
            { status: 409 },
          );
    const bot = await verifyTurnstile(request, turnstileToken, "consultation");
    if (!bot.ok || !bot.configured)
      return secureJson(
        { error: "Completa la comprobación de seguridad y vuelve a enviar." },
        { status: 400 },
      );
    const design = input.design;
    let commercial = null;
    let productSnapshot = null;
    if (design) {
      const product = productForDraft(design, await readCatalog());
      if (
        !product ||
        !product.colors.some((c) => c.name === design.color) ||
        !product.designs?.some(
          (d) =>
            d.id === design.designStyle &&
            d.active &&
            d.products.includes(product.slug),
        )
      )
        return secureJson(
          {
            error:
              "La selección ha cambiado en el catálogo. Revísala en el personalizador.",
          },
          { status: 400 },
        );
      productSnapshot = product;
      if (design.quantity)
        commercial = createCommercialSnapshot(
          product,
          design.quantity,
          selectionForDraft(design, product),
        );
      let logo;
      try {
        logo = decodeLogo(design.frontLogo);
      } catch {
        return secureJson(
          { error: "El archivo del logo no es válido." },
          { status: 400 },
        );
      }
      if (logo) {
        if (!env.BUCKET)
          return secureJson(
            {
              error:
                "Los archivos aún no están disponibles. Quita el logo o contacta por WhatsApp.",
            },
            { status: 503 },
          );
        logoKey = `consultations/${crypto.randomUUID()}/logo`;
        await env.BUCKET.put(logoKey, logo.bytes.buffer as ArrayBuffer, {
          httpMetadata: { contentType: logo.type },
        });
      }
    }
    const reference = `TSG-C-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`,
      now = Date.now();
    // D1 batch is atomic: either receipt and notification job both exist, or neither does.
    writeAttempted = true;
    await DB.batch([
      DB.prepare(
        "INSERT OR IGNORE INTO consultations(id,request_key,request_hash,name,email,phone,group_name,desired_date,destination,notes,quantity,configuration_json,commercial_json,product_json,logo_key,privacy_version,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(
        reference,
        input.requestKey,
        hash,
        input.name,
        input.email,
        input.phone,
        input.groupName,
        input.desiredDate,
        input.destination,
        input.notes,
        input.quantity,
        design ? JSON.stringify({ ...design, frontLogo: "" }) : null,
        commercial ? JSON.stringify(commercial) : null,
        productSnapshot ? JSON.stringify(productSnapshot) : null,
        logoKey,
        CONSULTATION_PRIVACY_VERSION,
        now,
        now,
      ),
      DB.prepare(
        "INSERT OR IGNORE INTO notification_outbox(id,consultation_id,next_attempt_at) SELECT 'consultation-' || id,id,? FROM consultations WHERE request_key=?",
      ).bind(now, input.requestKey),
    ]);
    const saved = await DB.prepare(
      "SELECT id,request_hash,logo_key FROM consultations WHERE request_key=?",
    )
      .bind(input.requestKey)
      .first<{ id: string; request_hash: string; logo_key: string | null }>();
    if (!saved) throw new Error("receipt_missing");
    persisted = saved.logo_key === logoKey;
    if (logoKey && !persisted) await env.BUCKET?.delete(logoKey);
    if (saved.request_hash !== hash)
      return secureJson(
        {
          error:
            "La solicitud ya se recibió con otros datos. Recarga el formulario.",
        },
        { status: 409 },
      );
    if (saved.id === reference && request.headers.get("DNT") !== "1" && request.headers.get("Sec-GPC") !== "1") {
      await trackServerProductEvent("presupuesto_recorded", {
        source: "consultation",
        product_slug: design?.productSlug,
        quantity: input.quantity,
      });
    }
    return secureJson(
      { reference: saved.id, received: true },
      { status: saved.id === reference ? 201 : 200 },
    );
  } catch {
    if (logoKey && !persisted && !writeAttempted)
      await env.BUCKET?.delete(logoKey).catch(() => undefined);
    return secureJson(
      {
        error:
          "No podemos confirmar la recepción. Conserva esta página y vuelve a enviar; evitaremos duplicar la consulta.",
      },
      { status: 503 },
    );
  }
}
