import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import { digest, validToken } from "@/lib/launch-security";
import {
  readJsonBody,
  rejectCrossOriginMutation,
  secureJson,
} from "@/lib/request-security";
export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const DB = getSiteRuntimeEnv().DB;
  if (!DB || !validToken(token))
    return secureJson({ error: "Enlace no disponible." }, { status: 404 });
  try {
    const row = await DB.prepare(
      "SELECT configuration_json,product_json,expires_at FROM shared_designs WHERE token=? AND revoked_at IS NULL AND expires_at>?",
    )
      .bind(token, Date.now())
      .first<{
        configuration_json: string;
        product_json: string;
        expires_at: number;
      }>();
    if (!row)
      return secureJson(
        { error: "Este enlace ha caducado o se ha desactivado." },
        { status: 404 },
      );
    return secureJson(
      {
        design: JSON.parse(row.configuration_json),
        product: JSON.parse(row.product_json),
        expiresAt: row.expires_at,
      },
      { headers: { "Referrer-Policy": "no-referrer" } },
    );
  } catch {
    return secureJson(
      { error: "No se puede abrir la idea ahora." },
      { status: 503 },
    );
  }
}
export async function DELETE(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const origin = rejectCrossOriginMutation(request);
  if (origin) return origin;
  const { token } = await context.params,
    DB = getSiteRuntimeEnv().DB;
  if (!DB || !validToken(token))
    return secureJson({ error: "Enlace no disponible." }, { status: 404 });
  const body = await readJsonBody<{ revokeKey?: unknown }>(request, 1024);
  if ("response" in body) return body.response;
  if (
    !body.data ||
    typeof body.data.revokeKey !== "string" ||
    !validToken(body.data.revokeKey)
  )
    return secureJson({ error: "No autorizado." }, { status: 403 });
  try {
    const result = await DB.prepare(
      "UPDATE shared_designs SET revoked_at=?,configuration_json='{}',product_json='{}' WHERE token=? AND revoke_hash=? RETURNING token",
    )
      .bind(Date.now(), token, await digest(body.data.revokeKey))
      .first();
    return result
      ? secureJson({ revoked: true })
      : secureJson({ error: "No autorizado." }, { status: 403 });
  } catch {
    return secureJson({ error: "No se pudo desactivar." }, { status: 503 });
  }
}
