import Link from "next/link";
import type { Dict, Lang } from "@/lib/i18n";
import type { Recommendation } from "@/lib/hotels/model";
import { formatMoney } from "@/lib/util/format";
import { areaName } from "@/lib/content/areas";
import { DemoBadge, FreshnessBadge, Stars } from "./ui";

export function BestValue({ recs, lang, d, qs }: { recs: Recommendation[]; lang: Lang; d: Dict; qs: string }) {
  if (!recs.length) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {recs.map((r) => {
        const h = r.hotel;
        const name = lang === "ar" && h.name_ar ? h.name_ar : h.name_en;
        return (
          <Link key={r.category} href={`/${lang}/hotels/${h.slug}?${qs}`} className="card flex flex-col gap-3 p-5 transition hover:border-gold-400 hover:shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between gap-2">
              <p className="eyebrow">{d.bestValue.categories[r.category]}</p>
              {h.is_demo && <DemoBadge d={d} />}
            </div>
            <div>
              <h3 className="text-xl font-semibold leading-snug text-date-700">{name}</h3>
              <p className="mt-1 flex items-center gap-2 text-xs text-muted"><Stars n={h.star_rating} /> {areaName(h.area, lang)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted">{d.bestValue.why}</p>
              <ul className="mt-1 space-y-1 text-sm text-date-700">
                {r.reasons.slice(0, 3).map((x, i) => <li key={i} className="flex gap-2"><span className="text-gold-500">◆</span>{x[lang]}</li>)}
              </ul>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="font-semibold text-date-700"><span className="num">{formatMoney(h.minNightly, h.currency, lang)}</span> <span className="text-xs font-normal text-muted">{d.hotels.perNight}</span></p>
              {h.priceFreshness && <FreshnessBadge f={h.priceFreshness} d={d} at={h.priceVerifiedAt} lang={lang} />}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
