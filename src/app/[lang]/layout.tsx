import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Cormorant_Garamond, Manrope, Amiri, IBM_Plex_Sans_Arabic } from "next/font/google";
import "../globals.css";
import { dir, getDict, isLang, LANGS } from "@/lib/i18n";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { isDemoMode } from "@/lib/providers";
import { SITE_URL } from "@/lib/site";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const amiri = Amiri({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-plex-arabic", display: "swap" });

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const ar = lang === "ar";
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: ar ? "نُزهة قطر – قارن الفنادق واكتشف قطر" : "NUZHA QATAR – Compare Qatar hotels & discover events", template: ar ? "%s | نُزهة قطر" : "%s | NUZHA QATAR" },
    description: ar
      ? "اكتشف قطر، قارن أفضل عروض الفنادق واستمتع بتجارب لا تُنسى. فعاليات قطر ووجهاتها وعطلات نهاية الأسبوع."
      : "Discover Qatar, compare the best hotel deals and experience unforgettable moments. Hotel price comparison, events and things to do in Qatar.",
    applicationName: "NUZHA QATAR",
  };
}

export const viewport: Viewport = { themeColor: "#faf6ee", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  return (
    <html lang={lang === "ar" ? "ar-QA" : "en"} dir={dir(lang)} className={`${cormorant.variable} ${manrope.variable} ${amiri.variable} ${plexArabic.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-md focus:bg-cream focus:px-3 focus:py-2">Skip to content</a>
        {isDemoMode() && (
          <div className="bg-date-700 text-center text-xs text-sand-100">
            <p className="container-x py-2">{d.demo.banner}</p>
          </div>
        )}
        <Header lang={lang} d={d} />
        <main id="main" className="flex-1">{children}</main>
        <Footer lang={lang} d={d} />
      </body>
    </html>
  );
}
