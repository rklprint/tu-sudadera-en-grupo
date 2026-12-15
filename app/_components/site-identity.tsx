import { BRAND } from "@/lib/brand";
import { CONTACT_EMAIL, CONTACT_PHONE_HREF } from "@/lib/contact";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export function SiteIdentity() {
  const url = new URL("/", SITE_URL).href;
  const organizationId = `${url}#organization`;
  const identity = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: SITE_NAME,
        inLanguage: "es",
        publisher: { "@id": organizationId },
      },
      {
        "@type": "Organization",
        "@id": organizationId,
        url,
        logo: new URL(BRAND.logo, url).href,
        name: SITE_NAME,
        email: CONTACT_EMAIL,
        telephone: CONTACT_PHONE_HREF.slice(4),
        sameAs: [BRAND.instagram],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(identity).replace(/</g, "\\u003c") }} />;
}
