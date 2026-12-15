import type { MetadataRoute } from "next";
import { audiencePageList } from "@/app/_content/audiences";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/precios", "/personalizador", "/disenos", "/presupuesto", "/instagram",
    ...audiencePageList.map((page) => `/${page.slug}`)];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
