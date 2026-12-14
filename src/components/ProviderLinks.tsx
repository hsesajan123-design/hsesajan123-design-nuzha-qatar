import type { Dict, Lang } from "@/lib/i18n";
import { LINK_PROVIDERS, providerSearchUrl, type StayQuery } from "@/lib/providers/links";

/** Real provider searches with the visitor's dates and guests – always available, even without API access. */
export function ProviderLinks({ term, q, d, lang, title }: { term: string; q: StayQuery; d: Dict; lang: Lang; title?: string }) {
  return (
    <div className="card p-5">
      <p className="mb-3 text-sm font-semibold text-date-700">{title ?? d.hotels.searchOn}</p>
      <ul className="flex flex-wrap gap-2">
        {LINK_PROVIDERS.map((p) => (
          <li key={p.id}>
            <a href={`/api/out?p=${p.id}&term=${encodeURIComponent(term)}&checkin=${q.checkIn}&checkout=${q.checkOut}&adults=${q.adults}&children=${q.children}&rooms=${q.rooms}`}
              rel="nofollow sponsored noopener" target="_blank" className="btn-ghost px-4 py-2" hrefLang={lang}>
              {p.name} ↗
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">{d.hotel.notCompleted}</p>
    </div>
  );
}

export function directProviderUrl(id: Parameters<typeof providerSearchUrl>[0], term: string, q: StayQuery) {
  return providerSearchUrl(id, term, q);
}
