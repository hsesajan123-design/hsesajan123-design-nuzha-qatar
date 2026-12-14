import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Metadata with canonical + hreflang alternates for a path (without the /en or /ar prefix). */
export function pageMeta(lang: Lang, path: string, title: string, description: string, image?: string): Metadata {
  const p = path === "/" ? "" : path;
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${lang}${p}`,
      languages: { en: `${SITE_URL}/en${p}`, ar: `${SITE_URL}/ar${p}`, "x-default": `${SITE_URL}/en${p}` },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${lang}${p}`,
      siteName: lang === "ar" ? "نُزهة قطر" : "NUZHA QATAR",
      locale: lang === "ar" ? "ar_QA" : "en_GB",
      alternateLocale: lang === "ar" ? "en_GB" : "ar_QA",
      type: "website",
      ...(image ? { images: [image] } : {}),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
