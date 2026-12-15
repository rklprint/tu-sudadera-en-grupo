import Link from "next/link";
import { LaunchHeader, LaunchFooter } from "./launch-shell";
import s from "./launch.module.css";
export type LegalSection = {
  title: string;
  paragraphs: string[];
  items?: string[];
};
export function LegalPage({
  eyebrow,
  title,
  notice,
  sections,
}: {
  eyebrow: string;
  title: string;
  notice?: string;
  sections: LegalSection[];
}) {
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap} style={{ maxWidth: 860 }}>
        <header className={s.intro}>
          <span className={s.eyebrow}>{eyebrow}</span>
          <h1>{title}</h1>
          {notice && <p className={s.notice}>{notice}</p>}
        </header>
        {sections.map((section) => (
          <section key={section.title} style={{ marginBottom: 36 }}>
            <h2 style={{ fontSize: 28 }}>{section.title}</h2>
            {section.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {section.items && (
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <nav aria-label="Documentos legales" className={s.actions}>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/condiciones">Condiciones y aviso legal</Link>
        </nav>
      </main>
      <LaunchFooter />
    </div>
  );
}
