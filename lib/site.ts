import type { Metadata } from "next";

export const SITE_NAME = "Tu Sudadera en Grupo";
export const SITE_URL = "https://tusudaderaengrupo.es";
export const SITE_DESCRIPTION =
  "Sudaderas y camisetas personalizadas para colegios, promociones, peñas y equipos. Nombre individual incluido. Explora prendas y precios o cuéntanos la idea de vuestro grupo.";
// Use an owner-supplied product photo until the original brand artwork arrives.
export const SOCIAL_IMAGE = "/products/gildan-18500/definitive/sudadera-frontal-lazo-azul-cielo.webp";

const socialImage = {
  url: SOCIAL_IMAGE,
  width: 1139,
  height: 1381,
  alt: "Sudadera azul cielo para personalizar — Tu Sudadera en Grupo",
};

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
};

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
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "es_ES",
      type: "website",
      images: [socialImage],
    },
    twitter: {
      card: "summary",
      title: fullTitle,
      description,
      images: [SOCIAL_IMAGE],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          noarchive: true,
          noimageindex: true,
          googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
          },
        }
      : undefined,
  };
}
