import { getAdminApiUser } from "@/lib/admin-auth";
import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import {
  readJsonBody,
  rejectCrossOriginMutation,
  secureJson,
} from "@/lib/request-security";
export async function GET() {
  if (!(await getAdminApiUser()))
    return secureJson({ error: "Acceso no autorizado." }, { status: 403 });
  try {
    const result = await getSiteRuntimeEnv()
      .DB!.prepare(
        "SELECT c.*,o.status AS notification_status,o.attempts AS notification_attempts FROM consultations c LEFT JOIN notification_outbox o ON o.consultation_id=c.id ORDER BY c.created_at DESC LIMIT 100",
      )
      .all();
    return secureJson({ consultations: result.results });
  } catch {
    return secureJson(
      { error: "No se ha podido cargar la bandeja." },
      { status: 503 },
    );
  }
}
export async function PATCH(request: Request) {
  const origin = rejectCrossOriginMutation(request);
  if (origin) return origin;
  if (!(await getAdminApiUser()))
    return secureJson({ error: "Acceso no autorizado." }, { status: 403 });
  const body = await readJsonBody<{ id?: string; status?: string }>(
    request,
    2048,
  );
  if ("response" in body) return body.response;
  if (
    !body.data ||
    !/^TSG-C-[A-F\d]{16}$/.test(body.data.id || "") ||
    !["new", "contacted", "proposal", "closed"].includes(body.data.status || "")
  )
    return secureJson({ error: "Datos no válidos." }, { status: 400 });
  try {
    const row = await getSiteRuntimeEnv()
      .DB!.prepare(
        "UPDATE consultations SET status=?,updated_at=? WHERE id=? RETURNING id",
      )
      .bind(body.data.status!, Date.now(), body.data.id!)
      .first();
    return row
      ? secureJson({ updated: true })
      : secureJson({ error: "Consulta no encontrada." }, { status: 404 });
  } catch {
    return secureJson({ error: "No se pudo actualizar." }, { status: 503 });
  }
}
