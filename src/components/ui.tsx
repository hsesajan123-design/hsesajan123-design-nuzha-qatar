import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import type { Freshness } from "@/lib/hotels/model";
import { formatDateTime } from "@/lib/util/format";

export function Stars({ n, label }: { n: number | null; label?: string }) {
  if (!n) return null;
  const full = Math.round(n);
  return (
    <span className="inline-flex items-center gap-0.5 text-gold-500" aria-label={label ?? `${full} stars`} title={label}>
      {Array.from({ length: full }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current" aria-hidden="true"><path d="m10 1.8 2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8L6 11.8l-4.3-4 5.8-.7z" /></svg>
      ))}
    </span>
  );
}

export function Rating({ score, reviews, d, lang }: { score: number | null; reviews: number | null; d: Dict; lang: Lang }) {
  if (score == null) return null;
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="num rounded-md bg-date-700 px-1.5 py-0.5 text-xs font-bold text-cream">{score.toFixed(1)}</span>
      {reviews != null && <span className="text-muted">{d.hotels.reviews.replace("{n}", new Intl.NumberFormat(lang === "ar" ? "ar-QA-u-nu-latn" : "en-GB").format(reviews))}</span>}
    </span>
  );
}

const FRESH_STYLE: Record<Freshness, string> = {
  verified: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
  pending: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  failed: "bg-red-50 text-red-800 ring-1 ring-red-200",
  expired: "bg-stone-100 text-stone-600 ring-1 ring-stone-200",
  demo: "bg-sand-100 text-terracotta-700 ring-1 ring-terracotta-400/40",
};

export function FreshnessBadge({ f, d, at, lang }: { f: Freshness; d: Dict; at?: string | null; lang: Lang }) {
  const help = { verified: d.freshness.verifiedHelp, pending: d.freshness.pendingHelp, failed: d.freshness.failedHelp, expired: d.freshness.expiredHelp, demo: d.demo.priceBadge }[f];
  return (
    <span className={`badge ${FRESH_STYLE[f]}`} title={`${help}${at ? ` · ${d.hotel.priceVerified}: ${formatDateTime(at, lang)}` : ""}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${f === "verified" ? "bg-emerald-500" : f === "pending" ? "bg-amber-500" : f === "failed" ? "bg-red-500" : f === "demo" ? "bg-terracotta-500" : "bg-stone-400"}`} />
      {f === "demo" ? d.demo.priceBadge : d.freshness[f]}
    </span>
  );
}

export function DemoBadge({ d, kind = "data" }: { d: Dict; kind?: "data" | "event" }) {
  return <span className="badge bg-terracotta-500/10 text-terracotta-700 ring-1 ring-terracotta-500/30">{kind === "event" ? d.demo.sampleEvent : d.demo.badge}</span>;
}

export function SponsoredBadge({ d }: { d: Dict }) {
  return <span className="badge bg-gold-300/30 text-gold-600 ring-1 ring-gold-400/50">{d.hotels.sponsored}</span>;
}

export function SectionHeading({ eyebrow, title, text, href, linkLabel }: { eyebrow?: string; title: string; text?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-3xl font-semibold text-date-700 md:text-4xl">{title}</h2>
        {text && <p className="mt-2 text-muted">{text}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="text-sm font-semibold text-terracotta-600 hover:text-terracotta-700">{linkLabel} →</Link>
      )}
    </div>
  );
}

export function PageHero({ eyebrow, title, text, children }: { eyebrow?: string; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-sand-50">
      <div className="container-x py-12 md:py-16">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="text-4xl font-semibold text-date-700 md:text-5xl">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-lg text-muted">{text}</p>}
        {children}
      </div>
    </section>
  );
}

export function Notice({ children, tone = "sand" }: { children: React.ReactNode; tone?: "sand" | "warn" }) {
  return (
    <div role="note" className={`rounded-xl border px-4 py-3 text-sm ${tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-line bg-sand-50 text-date-700"}`}>
      {children}
    </div>
  );
}
