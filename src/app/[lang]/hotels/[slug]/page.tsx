import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLang, t, type Dict } from "@/lib/i18n";
import { getHotel, hotelOffersFor, parseHotelFilters } from "@/lib/hotels/queries";
import { eventsNear } from "@/lib/events/queries";
import { areaName, AREA_BY_SLUG, AREAS } from "@/lib/content/areas";
import { formatDateTime, formatMoney } from "@/lib/util/format";
import { nightsBetween, qatarDate } from "@/lib/util/time";
import { Visual } from "@/components/Artwork";
import { EventCard, hotelArt } from "@/components/Cards";
import { FavButton } from "@/components/Favourites";
import { MapView } from "@/components/MapView";
import { ProviderLinks } from "@/components/ProviderLinks";
import { SearchPanel } from "@/components/SearchPanel";
import { DemoBadge, FreshnessBadge, Notice, Rating, SponsoredBadge, Stars } from "@/components/ui";
import { JsonLd, pageMeta, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/hotels/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const h = await getHotel(slug);
  if (!h || !isLang(lang)) return {};
  const name = lang === "ar" && h.row.name_ar ? h.row.name_ar : h.row.name_en;
  return pageMeta(lang, `/hotels/${slug}`, `${name} – ${lang === "ar" ? "قارن الأسعار" : "compare prices"}`, String((lang === "ar" ? h.detail.description_ar : h.detail.description_en) || name).slice(0, 160));
}

export default async function HotelPage({ params, searchParams }: PageProps<"/[lang]/hotels/[slug]">) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();
  const d = getDict(lang);
  const h = await getHotel(slug);
  if (!h) notFound();
  const f = parseHotelFilters({ ...(await searchParams), destination: h.row.area });
  const { offers, comparison } = await hotelOffersFor(h.row.id, f.q);
  const nights = nightsBetween(f.q.checkIn, f.q.checkOut);
  const name = lang === "ar" && h.row.name_ar ? h.row.name_ar : h.row.name_en;
  const det = h.detail as Record<string, string | number | null>;
  const desc = String((lang === "ar" ? det.description_ar : det.description_en) || det.description_en || "");
  const lastVerified = offers.map((o) => o.last_verified_at).filter(Boolean).sort().at(-1) ?? null;
  const nearby = h.row.lat != null ? await eventsNear(h.row.lat, h.row.lng!, f.q.checkIn, f.q.checkOut) : [];
  const lowest = comparison.lowestOverall;
  const pol = (en: unknown, ar: unknown) => String((lang === "ar" ? ar : en) || en || d.common.unknown);

  return (
    <article>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Hotel", name: h.row.name_en, alternateName: h.row.name_ar || undefined, url: `${SITE_URL}/${lang}/hotels/${slug}`,
        address: { "@type": "PostalAddress", streetAddress: det.address_en || undefined, addressLocality: AREA_BY_SLUG[h.row.area]?.en, addressCountry: "QA" },
        geo: h.row.lat != null ? { "@type": "GeoCoordinates", latitude: h.row.lat, longitude: h.row.lng } : undefined,
        starRating: h.row.star_rating ? { "@type": "Rating", ratingValue: h.row.star_rating } : undefined,
        // Only publish review data for real (non-demo) properties.
        aggregateRating: !h.row.is_demo && h.row.guest_rating ? { "@type": "AggregateRating", ratingValue: h.row.guest_rating, bestRating: 10, reviewCount: h.row.review_count } : undefined,
      }} />
      <div className="relative h-64 md:h-96">
        <Visual src={h.row.images[0]?.url} alt={name} fallback={hotelArt(h.row)} className="absolute inset-0 h-full w-full" />
        {h.row.images[0]?.credit && <p className="absolute bottom-2 end-3 rounded bg-cream/80 px-2 text-[10px] text-muted">© {h.row.images[0].credit}</p>}
      </div>
      <div className="container-x -mt-16 relative">
        <div className="card p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Stars n={h.row.star_rating} label={h.row.star_rating ? t(d.hotels.stars_n, { n: h.row.star_rating }) : undefined} />
                <span className="text-sm text-muted">{areaName(h.row.area, lang)}</span>
                {h.row.is_demo && <DemoBadge d={d} />}
                {h.row.is_sponsored && <SponsoredBadge d={d} />}
              </div>
              <h1 className="text-4xl font-semibold text-date-700 md:text-5xl">{name}</h1>
              <div className="mt-3"><Rating score={h.row.guest_rating} reviews={h.row.review_count} d={d} lang={lang} /></div>
            </div>
            <FavButton item={{ type: "hotel", slug, title: name, href: `/${lang}/hotels/${slug}` }} labels={{ add: d.fav.add, remove: d.fav.remove }} />
          </div>
          <dl className="mt-6 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
            <div><dt className="label">{d.hotel.infoUpdated}</dt><dd className="num text-date-700">{formatDateTime(h.row.info_updated_at, lang)}</dd></div>
            <div><dt className="label">{d.hotel.priceVerified}</dt><dd className="num text-date-700">{lastVerified ? formatDateTime(lastVerified, lang) : d.freshness.pending}</dd></div>
          </dl>
        </div>
      </div>

      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          <section id="compare" aria-labelledby="compare-h">
            <h2 id="compare-h" className="text-3xl font-semibold text-date-700">{d.hotel.compare}</h2>
            <p className="mb-4 mt-1 text-sm text-muted">{d.hotel.compareText}</p>
            <details className="card mb-5 p-4" open={false}>
              <summary className="cursor-pointer text-sm font-semibold text-terracotta-600">{d.hotel.changeDates}</summary>
              <div className="mt-4"><SearchPanel lang={lang} labels={d.search} areas={AREAS.map((a) => ({ slug: a.slug, name: a[lang] }))} initial={{ destination: h.row.area, ...f.q }} today={qatarDate()} variant="bar" action={`/${lang}/hotels/${slug}`} /></div>
            </details>
            {h.row.is_demo && <div className="mb-4"><Notice>{d.demo.banner}</Notice></div>}
            {lowest && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-gold-400 bg-sand-50 p-5">
                <div>
                  <p className="eyebrow">{lowest.freshness === "demo" ? d.hotels.lowestDemo : d.hotels.lowest}</p>
                  <p className="mt-1 text-3xl font-semibold text-date-700"><span className="num">{formatMoney(lowest.total_price, lowest.currency, lang)}</span> <span className="text-sm font-normal text-muted">{nights === 1 ? d.hotels.totalOne : t(d.hotels.total, { n: nights })}</span></p>
                  <p className="text-sm text-muted">{lowest.provider_name} · {d.roomTypes[lowest.room_code as keyof Dict["roomTypes"]]} · {d.meal[lowest.meal_plan as keyof Dict["meal"]]} · {d.cancel[lowest.cancellation as keyof Dict["cancel"]]}</p>
                </div>
                <a href={`/api/go/${lowest.id}`} rel="nofollow sponsored noopener" target="_blank" className="btn-primary">{d.hotels.viewDeal} ↗</a>
              </div>
            )}
            {comparison.groups.length ? (
              <div className="space-y-5">
                {comparison.groups.map((g) => (
                  <div key={g.key} className="card overflow-hidden">
                    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sand-50 px-4 py-3 text-sm">
                      <span className="font-semibold text-date-700">{d.roomTypes[g.room_code as keyof Dict["roomTypes"]] ?? g.room_code}</span>
                      <span className="chip">{d.meal[g.meal_plan as keyof Dict["meal"]]}</span>
                      <span className={`chip ${g.cancellation === "free" ? "border-emerald-200 text-emerald-800" : ""}`}>{d.cancel[g.cancellation as keyof Dict["cancel"]]}</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-sm">
                        <thead className="text-start text-xs text-muted">
                          <tr>
                            <th className="px-4 py-2 text-start font-medium">{d.hotel.provider}</th>
                            <th className="px-4 py-2 text-start font-medium">{d.hotel.pricePerNight}</th>
                            <th className="px-4 py-2 text-start font-medium">{d.hotel.taxes}</th>
                            <th className="px-4 py-2 text-start font-medium">{d.hotel.totalPrice}</th>
                            <th className="px-4 py-2 text-start font-medium">{d.hotel.status}</th>
                            <th className="px-4 py-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {g.offers.map((o) => (
                            <tr key={o.id} className={o.isLowest ? "bg-emerald-50/50" : o.freshness === "expired" ? "opacity-50" : ""}>
                              <td className="px-4 py-3">
                                <span className="font-semibold text-date-700">{o.provider_name}</span>
                                <span className="block text-xs text-muted">{o.room_name}</span>
                                {o.promotion_text && <span className="block text-xs text-terracotta-600">{o.promotion_text}</span>}
                              </td>
                              <td className="num px-4 py-3">{formatMoney(o.price_per_night, o.currency, lang)}</td>
                              <td className="num px-4 py-3 text-muted">{o.taxes_fees == null ? d.hotel.taxesUnknown : o.taxes_fees === 0 ? d.hotel.taxesIncluded : formatMoney(o.taxes_fees, o.currency, lang)}</td>
                              <td className="num px-4 py-3 font-semibold text-date-700">{formatMoney(o.total_price, o.currency, lang)}{o.isLowest && <span className="ms-2 badge bg-emerald-100 text-emerald-800">↓</span>}</td>
                              <td className="px-4 py-3"><FreshnessBadge f={o.freshness} d={d} at={o.last_verified_at} lang={lang} /><span className="mt-1 block text-xs text-muted">{d.avail[o.availability as keyof Dict["avail"]]}</span></td>
                              <td className="px-4 py-3 text-end">
                                {o.freshness !== "expired" ? <a href={`/api/go/${o.id}`} rel="nofollow sponsored noopener" target="_blank" className="btn-dark px-4 py-2">{d.hotels.viewDeal}</a> : <span className="text-xs text-muted">{d.freshness.expired}</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-muted">{d.hotel.recheckNote} {d.hotel.notCompleted}</p>
              </div>
            ) : (
              <Notice>{d.hotel.noOffers}</Notice>
            )}
          </section>

          {desc && (
            <section><h2 className="mb-3 text-3xl font-semibold text-date-700">{d.hotel.overview}</h2><p className="text-lg leading-relaxed text-date-700">{desc}</p></section>
          )}

          {h.rooms.length > 0 && (
            <section>
              <h2 className="mb-3 text-3xl font-semibold text-date-700">{d.hotel.rooms}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {h.rooms.map((r) => (
                  <li key={r.code} className="card p-4">
                    <p className="font-semibold text-date-700">{lang === "ar" ? d.roomTypes[r.code as keyof Dict["roomTypes"]] : r.name_en}</p>
                    {r.max_occupancy && <p className="text-sm text-muted">{lang === "ar" ? "حتى" : "Up to"} <span className="num">{r.max_occupancy}</span> {d.common.guests}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-3xl font-semibold text-date-700">{d.hotel.facilities}</h2>
            <ul className="flex flex-wrap gap-2">
              {(h.row.amenities ?? []).map((a) => <li key={a} className="chip px-3 py-1.5 text-sm">✓ {d.amenities[a as keyof Dict["amenities"]] ?? a}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-3xl font-semibold text-date-700">{d.hotel.policies}</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="card p-4"><dt className="label">{d.hotel.checkIn}</dt><dd className="num">{String(det.check_in_from ?? d.common.unknown)}</dd></div>
              <div className="card p-4"><dt className="label">{d.hotel.checkOut}</dt><dd className="num">{String(det.check_out_until ?? d.common.unknown)}</dd></div>
              <div className="card p-4"><dt className="label">{d.hotel.children}</dt><dd>{pol(det.child_policy_en, det.child_policy_ar)}</dd></div>
              <div className="card p-4"><dt className="label">{d.hotel.extraBed}</dt><dd>{pol(det.extra_bed_policy_en, det.extra_bed_policy_ar)}</dd></div>
              <div className="card p-4 sm:col-span-2"><dt className="label">{d.hotel.cancellation}</dt><dd>{lang === "ar" ? "تختلف شروط الإلغاء حسب العرض – راجع عمود الإلغاء في جدول المقارنة وموقع المزود." : "Cancellation terms vary by offer – see the cancellation column in the comparison and the provider's site."}</dd></div>
            </dl>
          </section>

          {nearby.length > 0 && (
            <section>
              <h2 className="mb-4 text-3xl font-semibold text-date-700">{d.hotel.nearbyEvents}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{nearby.slice(0, 4).map((e) => <EventCard key={e.id} e={e} lang={lang} d={d} />)}</div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card space-y-3 p-5 text-sm">
            <p className="font-display text-xl text-date-700">{d.hotel.location}</p>
            <p><span className="label">{d.hotel.address}</span>{pol(det.address_en, det.address_ar)}</p>
            {h.row.lat != null && <p><span className="label">{d.hotel.coordinates}</span><span className="num">{h.row.lat.toFixed(4)}, {h.row.lng!.toFixed(4)}</span></p>}
            {(det.phone || det.email || det.website) && (
              <p><span className="label">{d.hotel.contact}</span>{[det.phone, det.email].filter(Boolean).join(" · ")} {det.website && <a className="text-terracotta-600 underline" href={String(det.website)} rel="noopener" target="_blank">{lang === "ar" ? "الموقع" : "Website"}</a>}</p>
            )}
            {h.row.lat != null && (
              <MapView points={[{ id: slug, lat: h.row.lat, lng: h.row.lng!, kind: "hotel", label: name, highlight: true }]} center={[h.row.lat, h.row.lng!]} zoom={13} className="h-56" attribution={d.map.attribution} />
            )}
            <Link href={`/${lang}/map?focus=${slug}`} className="text-sm font-semibold text-terracotta-600">{d.explore.onMap} →</Link>
          </div>
          <ProviderLinks term={`${h.row.is_demo ? AREA_BY_SLUG[h.row.area]?.searchTerm ?? "Doha, Qatar" : `${h.row.name_en}, Qatar`}`} q={f.q} d={d} lang={lang} />
        </aside>
      </div>
    </article>
  );
}
