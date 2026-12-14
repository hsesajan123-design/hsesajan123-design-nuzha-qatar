import { NextResponse, type NextRequest } from "next/server";

const LANGS = ["en", "ar"];

/** Locale routing: /hotels → /en/hotels (or /ar/... from cookie / Accept-Language). */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LANGS.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return NextResponse.next();
  const cookie = request.cookies.get("nuzha_lang")?.value;
  const accept = request.headers.get("accept-language") ?? "";
  const lang = cookie && LANGS.includes(cookie) ? cookie : /^\s*ar\b/i.test(accept) ? "ar" : "en";
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|favicon.ico|icon.svg|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|.*\\..*).*)"],
};
