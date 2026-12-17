import type { MetadataRoute } from "next";
import { isPreviewEnvironment, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (isPreviewEnvironment()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/d/", "/api/", "/admin", "/pedido", "/participante", "/pago", "/presupuesto/recibido"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
