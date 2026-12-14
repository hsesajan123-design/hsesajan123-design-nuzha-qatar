/**
 * Public deep links to provider search results. They contain only search parameters
 * (destination, dates, occupancy) plus our affiliate ID when configured, which providers' affiliate
 * programmes permit. No scraping is involved.
 */
export interface StayQuery {
  checkIn: string; // yyyy-mm-dd
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  childAges?: number[];
}

export type LinkProviderId = "booking" | "agoda" | "expedia" | "hotelscom" | "tripcom";

export const LINK_PROVIDERS: { id: LinkProviderId; name: string }[] = [
  { id: "booking", name: "Booking.com" },
  { id: "agoda", name: "Agoda" },
  { id: "expedia", name: "Expedia" },
  { id: "hotelscom", name: "Hotels.com" },
  { id: "tripcom", name: "Trip.com" },
];

function nights(q: StayQuery) {
  return Math.max(1, Math.round((Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000));
}

function ages(q: StayQuery) {
  return Array.from({ length: q.children }, (_, i) => q.childAges?.[i] ?? 8);
}

export function providerSearchUrl(
  provider: LinkProviderId,
  term: string,
  q: StayQuery,
  env: Record<string, string | undefined> = process.env,
): string {
  switch (provider) {
    case "booking": {
      const u = new URL("https://www.booking.com/searchresults.html");
      u.searchParams.set("ss", term);
      u.searchParams.set("checkin", q.checkIn);
      u.searchParams.set("checkout", q.checkOut);
      u.searchParams.set("group_adults", String(q.adults));
      u.searchParams.set("group_children", String(q.children));
      u.searchParams.set("no_rooms", String(q.rooms));
      for (const a of ages(q)) u.searchParams.append("age", String(a));
      u.searchParams.set("selected_currency", "QAR");
      if (env.BOOKING_AFFILIATE_ID) u.searchParams.set("aid", env.BOOKING_AFFILIATE_ID);
      return u.toString();
    }
    case "agoda": {
      const u = new URL("https://www.agoda.com/search");
      u.searchParams.set("textToSearch", term);
      u.searchParams.set("checkIn", q.checkIn);
      u.searchParams.set("los", String(nights(q)));
      u.searchParams.set("rooms", String(q.rooms));
      u.searchParams.set("adults", String(q.adults));
      u.searchParams.set("children", String(q.children));
      if (q.children) u.searchParams.set("childages", ages(q).join(","));
      u.searchParams.set("currencyCode", "QAR");
      if (env.AGODA_SITE_ID) u.searchParams.set("cid", env.AGODA_SITE_ID);
      return u.toString();
    }
    case "expedia":
    case "hotelscom": {
      const base = provider === "expedia" ? "https://www.expedia.com/Hotel-Search" : "https://www.hotels.com/Hotel-Search";
      const u = new URL(base);
      u.searchParams.set("destination", term);
      u.searchParams.set("startDate", q.checkIn);
      u.searchParams.set("endDate", q.checkOut);
      u.searchParams.set("adults", String(q.adults));
      if (q.children) u.searchParams.set("children", ages(q).map((a) => `1_${a}`).join(","));
      u.searchParams.set("rooms", String(q.rooms));
      const aff = provider === "expedia" ? env.EXPEDIA_AFFILIATE_ID : env.HOTELSCOM_AFFILIATE_ID;
      if (aff) u.searchParams.set("affcid", aff);
      return u.toString();
    }
    case "tripcom": {
      const u = new URL("https://www.trip.com/hotels/list");
      u.searchParams.set("keyword", term);
      u.searchParams.set("checkin", q.checkIn.replaceAll("-", "/"));
      u.searchParams.set("checkout", q.checkOut.replaceAll("-", "/"));
      u.searchParams.set("adult", String(q.adults));
      u.searchParams.set("children", String(q.children));
      if (q.children) u.searchParams.set("ages", ages(q).join(","));
      u.searchParams.set("crn", String(q.rooms));
      u.searchParams.set("curr", "QAR");
      if (env.TRIPCOM_ALLIANCE_ID) u.searchParams.set("Allianceid", env.TRIPCOM_ALLIANCE_ID);
      if (env.TRIPCOM_SID) u.searchParams.set("SID", env.TRIPCOM_SID);
      return u.toString();
    }
  }
}

/** Only allow redirects to known provider hosts (prevents open-redirect abuse). */
export const ALLOWED_REDIRECT_HOSTS = [
  "booking.com", "agoda.com", "expedia.com", "hotels.com", "trip.com",
];
export function isAllowedRedirect(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    return ALLOWED_REDIRECT_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
