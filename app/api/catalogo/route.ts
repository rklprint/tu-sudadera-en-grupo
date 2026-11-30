import { publicCatalog } from "@/lib/public-catalog";
import { takeRateLimit } from "@/lib/request-security";

export async function GET(request: Request) {
  const limited = takeRateLimit(request, "catalog_read", { limit: 120, windowMs: 60_000 });
  if (limited) return limited;
  const catalog = await publicCatalog();
  return Response.json(catalog, {
    headers: {
      "Cache-Control": catalog.reference ? "no-store" : "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
