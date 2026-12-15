import type { Metadata } from "next";

export const SITE_NAME = "Tu Sudadera en Grupo";
export const SITE_URL = "https://tusudaderaengrupo.es";
export const SITE_DESCRIPTION =
  "Diseña sudaderas y camisetas para colegios, promociones y peñas. Calcula el precio por persona con IVA y prueba los colores y estampados de vuestro grupo.";
// Branded horizontal card for link previews; no customer imagery.
export const SOCIAL_IMAGE = "/brand/tsg-social.png";

const socialImage = {
  url: SOCIAL_IMAGE,
  width: 1200,
  height: 630,
  alt: "Una prenda. Todo lo que os une. Tu Sudadera en Grupo",
};

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
};

// Keep staging directives consistent in both the HTML and the Next response headers.
export function isPreviewEnvironment() {
  const { APP_ENV, VERCEL_ENV, NODE_ENV } = process.env;
  return Boolean((APP_ENV && APP_ENV !== "production") ||
    (VERCEL_ENV && VERCEL_ENV !== "production") || NODE_ENV === "development");
}

export function pageRobots(noIndex = false): NonNullable<Metadata["robots"]> {
  if (noIndex || isPreviewEnvironment()) return {
    index: false, follow: false, noarchive: true, noimageindex: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  };
  return {
    index: true, follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  };
}

export function createPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: noIndex ? null : { canonical: new URL(path, SITE_URL).href },
    openGraph: {
      title: fullTitle,
      description,
      url: noIndex ? undefined : new URL(path, SITE_URL).href,
      siteName: SITE_NAME,
      locale: "es_ES",
      type: "website",
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [SOCIAL_IMAGE],
    },
    robots: pageRobots(noIndex),
  };
}

const homepageTitle = "Sudaderas y camisetas personalizadas";
export const homepageMetadata: Metadata = {
  ...createPageMetadata({ title: homepageTitle, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: `${homepageTitle} | ${SITE_NAME}` },
};
