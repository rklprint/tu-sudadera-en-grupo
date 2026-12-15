import { getAdminApiUser } from "@/lib/admin-auth";
import { getSiteRuntimeEnv } from "@/lib/runtime-env";
import { secureJson } from "@/lib/request-security";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getAdminApiUser()))
    return secureJson({ error: "Acceso no autorizado." }, { status: 403 });
  const { id } = await params;
  if (!/^TSG-C-[A-F\d]{16}$/.test(id))
    return secureJson({ error: "No encontrado." }, { status: 404 });
  try {
    const env = getSiteRuntimeEnv(),
      row = await env
        .DB!.prepare("SELECT logo_key FROM consultations WHERE id=?")
        .bind(id)
        .first<{ logo_key: string | null }>();
    const logo = row?.logo_key ? await env.BUCKET?.get(row.logo_key) : null;
    if (!logo) return secureJson({ error: "No encontrado." }, { status: 404 });
    return new Response(logo.body, {
      headers: {
        "Content-Type":
          logo.httpMetadata?.contentType || "application/octet-stream",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, noimageindex",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return secureJson({ error: "No disponible." }, { status: 503 });
  }
}
