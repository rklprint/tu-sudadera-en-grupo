import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import s from "./breadcrumbs.module.css";

type Crumb = { name: string; path: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const trail = [{ name: "Inicio", path: "/" }, ...items];
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: new URL(path, SITE_URL).href,
    })),
  };
  return (
    <nav aria-label="Ruta de navegación" className={s.trail}>
      <ol>
        {trail.map(({ name, path }, index) => (
          <li key={path}>
            {index > 0 && <span aria-hidden="true" className={s.separator}>/</span>}
            {index === trail.length - 1
              ? <span aria-current="page">{name}</span>
              : <Link href={path}>{name}</Link>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    </nav>
  );
}
