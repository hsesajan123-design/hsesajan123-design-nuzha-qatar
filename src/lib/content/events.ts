export const EVENT_GROUPS = ["sports", "entertainment", "cultural", "exhibitions", "food", "tourism", "seasonal"] as const;
export type EventGroup = (typeof EVENT_GROUPS)[number];

export const EVENT_CATEGORIES: { code: string; group: EventGroup; en: string; ar: string }[] = [
  { code: "football", group: "sports", en: "Football", ar: "كرة القدم" },
  { code: "qsl", group: "sports", en: "Qatar Stars League", ar: "دوري نجوم قطر" },
  { code: "intl-tournament", group: "sports", en: "International tournaments", ar: "بطولات دولية" },
  { code: "tennis", group: "sports", en: "Tennis", ar: "التنس" },
  { code: "motorsport", group: "sports", en: "Motorsport", ar: "رياضة المحركات" },
  { code: "cricket", group: "sports", en: "Cricket", ar: "الكريكيت" },
  { code: "other-sports", group: "sports", en: "Other sports", ar: "رياضات أخرى" },
  { code: "concert", group: "entertainment", en: "Concerts", ar: "حفلات موسيقية" },
  { code: "live-music", group: "entertainment", en: "Live music", ar: "موسيقى حية" },
  { code: "comedy", group: "entertainment", en: "Comedy", ar: "كوميديا" },
  { code: "theatre", group: "entertainment", en: "Theatre", ar: "مسرح" },
  { code: "family-ent", group: "entertainment", en: "Family entertainment", ar: "ترفيه عائلي" },
  { code: "festival", group: "entertainment", en: "Festivals", ar: "مهرجانات" },
  { code: "national-day", group: "cultural", en: "Qatar National Day", ar: "اليوم الوطني لقطر" },
  { code: "heritage-festival", group: "cultural", en: "Heritage festivals", ar: "مهرجانات تراثية" },
  { code: "cultural-performance", group: "cultural", en: "Cultural performances", ar: "عروض ثقافية" },
  { code: "traditional", group: "cultural", en: "Traditional celebrations", ar: "احتفالات تقليدية" },
  { code: "art-exhibition", group: "cultural", en: "Art exhibitions", ar: "معارض فنية" },
  { code: "trade-fair", group: "exhibitions", en: "Trade fairs", ar: "معارض تجارية" },
  { code: "intl-exhibition", group: "exhibitions", en: "International exhibitions", ar: "معارض دولية" },
  { code: "tech", group: "exhibitions", en: "Technology events", ar: "فعاليات التكنولوجيا" },
  { code: "conference", group: "exhibitions", en: "Business conferences", ar: "مؤتمرات أعمال" },
  { code: "food-festival", group: "food", en: "Food festivals", ar: "مهرجانات الطعام" },
  { code: "culinary", group: "food", en: "Culinary events", ar: "فعاليات الطهي" },
  { code: "food-market", group: "food", en: "Food markets", ar: "أسواق الطعام" },
  { code: "restaurant-event", group: "food", en: "Restaurant events", ar: "فعاليات المطاعم" },
  { code: "desert-safari", group: "tourism", en: "Desert safari", ar: "سفاري الصحراء" },
  { code: "camping", group: "tourism", en: "Camping", ar: "التخييم" },
  { code: "beach-activity", group: "tourism", en: "Beach activities", ar: "أنشطة الشاطئ" },
  { code: "boat-trip", group: "tourism", en: "Boat trips", ar: "رحلات القوارب" },
  { code: "cultural-tour", group: "tourism", en: "Cultural tours", ar: "جولات ثقافية" },
  { code: "outdoor", group: "tourism", en: "Outdoor activities", ar: "أنشطة خارجية" },
  { code: "ramadan", group: "seasonal", en: "Ramadan", ar: "رمضان" },
  { code: "eid", group: "seasonal", en: "Eid", ar: "العيد" },
  { code: "winter-festival", group: "seasonal", en: "Winter festivals", ar: "مهرجانات الشتاء" },
  { code: "summer-festival", group: "seasonal", en: "Summer festivals", ar: "مهرجانات الصيف" },
  { code: "shopping", group: "seasonal", en: "Shopping events", ar: "فعاليات التسوق" },
  { code: "mall", group: "seasonal", en: "Mall activities", ar: "أنشطة المراكز التجارية" },
];

export const GROUP_NAMES: Record<EventGroup, { en: string; ar: string }> = {
  sports: { en: "Sports", ar: "رياضة" },
  entertainment: { en: "Entertainment", ar: "ترفيه" },
  cultural: { en: "Cultural", ar: "ثقافة" },
  exhibitions: { en: "Exhibitions", ar: "معارض" },
  food: { en: "Food", ar: "طعام" },
  tourism: { en: "Tourism", ar: "سياحة" },
  seasonal: { en: "Seasonal", ar: "موسمية" },
};

/** Real venues. Coordinates approximate. */
export const VENUES = [
  { slug: "lusail-stadium", en: "Lusail Stadium", ar: "استاد لوسيل", area: "lusail", lat: 25.4207, lng: 51.4904, website: "https://visitqatar.com/", indoor: false },
  { slug: "katara", en: "Katara Cultural Village", ar: "الحي الثقافي كتارا", area: "west-bay", lat: 25.36, lng: 51.526, website: "https://www.katara.net/", indoor: false },
  { slug: "qncc", en: "Qatar National Convention Centre", ar: "مركز قطر الوطني للمؤتمرات", area: "al-sadd", lat: 25.3195, lng: 51.4386, website: "https://www.qncc.qa/", indoor: true },
  { slug: "decc", en: "Doha Exhibition and Convention Center", ar: "مركز الدوحة للمعارض والمؤتمرات", area: "west-bay", lat: 25.3215, lng: 51.5286, website: "https://www.decc.qa/", indoor: true },
  { slug: "lusail-circuit", en: "Lusail International Circuit", ar: "حلبة لوسيل الدولية", area: "lusail", lat: 25.49, lng: 51.4542, website: "https://www.lcsc.qa/", indoor: false },
  { slug: "khalifa-stadium", en: "Khalifa International Stadium", ar: "استاد خليفة الدولي", area: "al-sadd", lat: 25.2637, lng: 51.4482, website: "https://visitqatar.com/", indoor: false },
  { slug: "doha-corniche", en: "Doha Corniche", ar: "كورنيش الدوحة", area: "corniche", lat: 25.302, lng: 51.525, website: "https://visitqatar.com/", indoor: false },
  { slug: "souq-waqif", en: "Souq Waqif", ar: "سوق واقف", area: "msheireb", lat: 25.2867, lng: 51.5333, website: "https://visitqatar.com/", indoor: false },
  { slug: "lusail-boulevard", en: "Lusail Boulevard", ar: "بوليفارد لوسيل", area: "lusail", lat: 25.4175, lng: 51.512, website: "https://visitqatar.com/", indoor: false },
  { slug: "sealine", en: "Sealine", ar: "سيلين", area: "sealine", lat: 24.88, lng: 51.505, website: "https://visitqatar.com/", indoor: false },
];

/** Hotel landing pages near major venues (SEO + event-based search). */
export const NEAR_VENUE_PAGES = [
  { slug: "lusail-stadium", venue: "lusail-stadium" },
  { slug: "katara", venue: "katara" },
  { slug: "qatar-national-convention-centre", venue: "qncc" },
  { slug: "doha-exhibition-and-convention-center", venue: "decc" },
  { slug: "lusail-international-circuit", venue: "lusail-circuit" },
];

/**
 * Event sources. None of these publish a public machine-readable feed we are licensed to import today,
 * so they are registered as "manual" (checked and entered by the admin) until a feed or API is approved.
 * When an ICS / RSS / JSON feed is available, change kind + url in Admin → Event sources and the daily
 * sync will start importing it automatically.
 */
export const EVENT_SOURCES = [
  { slug: "visit-qatar", name: "Visit Qatar", website: "https://visitqatar.com/", priority: 1, trusted: true },
  { slug: "qatar-calendar", name: "Qatar Calendar", website: "https://www.qatarcalendar.com/", priority: 2, trusted: true },
  { slug: "qatar-museums", name: "Qatar Museums", website: "https://qm.org.qa/", priority: 2, trusted: true },
  { slug: "katara", name: "Katara Cultural Village", website: "https://www.katara.net/", priority: 2, trusted: true },
  { slug: "qncc", name: "Qatar National Convention Centre", website: "https://www.qncc.qa/", priority: 3, trusted: true },
  { slug: "decc", name: "Doha Exhibition and Convention Center", website: "https://www.decc.qa/", priority: 3, trusted: true },
  { slug: "lusail-circuit", name: "Lusail International Circuit", website: "https://www.lcsc.qa/", priority: 3, trusted: true },
  { slug: "nuzha-editorial", name: "NUZHA editorial team", website: null, priority: 4, trusted: true },
  { slug: "nuzha-demo", name: "NUZHA demo data", website: null, priority: 9, trusted: false },
];

/** Demonstration events – fictional, dated relative to the seed date, badged "Demo" on the site. */
export const DEMO_EVENTS: {
  slug: string; en: string; ar: string; descEn: string; descAr: string; category: string; venue: string;
  dayOffset: number; days: number; startHour: number; endHour: number; priceMin: number | null; priceMax: number | null;
  isFree: boolean; family: boolean; indoor: boolean;
}[] = [
  { slug: "sample-desert-lights-festival", en: "Desert Lights Festival (Sample)", ar: "مهرجان أضواء الصحراء (نموذج)", descEn: "A sample evening festival of light installations and live oud music, used to demonstrate event listings.", descAr: "مهرجان مسائي نموذجي لعروض الإضاءة وموسيقى العود الحية، لعرض قوائم الفعاليات.", category: "festival", venue: "katara", dayOffset: 0, days: 10, startHour: 17, endHour: 23, priceMin: null, priceMax: null, isFree: true, family: true, indoor: false },
  { slug: "sample-winter-food-market", en: "Winter Food Market (Sample)", ar: "سوق الطعام الشتوي (نموذج)", descEn: "Sample food market with local producers and street food.", descAr: "سوق طعام نموذجي مع منتجين محليين وأطعمة الشارع.", category: "food-market", venue: "lusail-boulevard", dayOffset: 1, days: 3, startHour: 16, endHour: 23, priceMin: null, priceMax: null, isFree: true, family: true, indoor: false },
  { slug: "sample-stars-league-derby", en: "Stars League Derby Night (Sample)", ar: "ليلة ديربي دوري النجوم (نموذج)", descEn: "A sample league fixture to demonstrate sports listings and hotel suggestions.", descAr: "مباراة دوري نموذجية لعرض قوائم الرياضة واقتراحات الفنادق.", category: "qsl", venue: "khalifa-stadium", dayOffset: 4, days: 1, startHour: 19, endHour: 21, priceMin: 10, priceMax: 50, isFree: false, family: true, indoor: false },
  { slug: "sample-symphony-under-the-stars", en: "Symphony Under the Stars (Sample)", ar: "سيمفونية تحت النجوم (نموذج)", descEn: "Sample open-air orchestral concert.", descAr: "حفل أوركسترالي نموذجي في الهواء الطلق.", category: "concert", venue: "katara", dayOffset: 6, days: 1, startHour: 20, endHour: 22, priceMin: 150, priceMax: 600, isFree: false, family: false, indoor: false },
  { slug: "sample-grand-prix-weekend", en: "Lusail Racing Weekend (Sample)", ar: "عطلة سباقات لوسيل (نموذج)", descEn: "Sample motorsport weekend to demonstrate 'Find hotels for this event'.", descAr: "عطلة نهاية أسبوع نموذجية لرياضة المحركات لعرض ميزة البحث عن فنادق للفعالية.", category: "motorsport", venue: "lusail-circuit", dayOffset: 12, days: 3, startHour: 14, endHour: 22, priceMin: 250, priceMax: 2500, isFree: false, family: true, indoor: false },
  { slug: "sample-tech-summit", en: "Gulf Tech Summit (Sample)", ar: "قمة الخليج للتكنولوجيا (نموذج)", descEn: "Sample technology conference and exhibition.", descAr: "مؤتمر ومعرض تكنولوجيا نموذجي.", category: "tech", venue: "qncc", dayOffset: 9, days: 3, startHour: 9, endHour: 18, priceMin: 400, priceMax: 1800, isFree: false, family: false, indoor: true },
  { slug: "sample-home-and-design-expo", en: "Home & Design Expo (Sample)", ar: "معرض المنزل والتصميم (نموذج)", descEn: "Sample trade fair for interiors and design.", descAr: "معرض تجاري نموذجي للتصميم الداخلي.", category: "trade-fair", venue: "decc", dayOffset: 15, days: 4, startHour: 10, endHour: 22, priceMin: null, priceMax: null, isFree: true, family: true, indoor: true },
  { slug: "sample-comedy-night", en: "Arabic & English Comedy Night (Sample)", ar: "ليلة الكوميديا العربية والإنجليزية (نموذج)", descEn: "Sample stand-up comedy evening.", descAr: "أمسية كوميديا نموذجية.", category: "comedy", venue: "qncc", dayOffset: 2, days: 1, startHour: 20, endHour: 22, priceMin: 120, priceMax: 300, isFree: false, family: false, indoor: true },
  { slug: "sample-dhow-heritage-regatta", en: "Dhow Heritage Regatta (Sample)", ar: "سباق المراكب التراثية (نموذج)", descEn: "Sample traditional dhow sailing celebration on the bay.", descAr: "احتفال نموذجي بالإبحار بالمراكب التقليدية في الخليج.", category: "heritage-festival", venue: "doha-corniche", dayOffset: 7, days: 2, startHour: 15, endHour: 19, priceMin: null, priceMax: null, isFree: true, family: true, indoor: false },
  { slug: "sample-sealine-camping-weekend", en: "Sealine Family Camping Weekend (Sample)", ar: "عطلة التخييم العائلي في سيلين (نموذج)", descEn: "Sample guided camping weekend with stargazing.", descAr: "عطلة تخييم نموذجية مع مرشدين ومراقبة النجوم.", category: "camping", venue: "sealine", dayOffset: 3, days: 2, startHour: 15, endHour: 12, priceMin: 350, priceMax: 900, isFree: false, family: true, indoor: false },
  { slug: "sample-contemporary-art-show", en: "Contemporary Gulf Art Show (Sample)", ar: "معرض الفن الخليجي المعاصر (نموذج)", descEn: "Sample month-long gallery exhibition.", descAr: "معرض فني نموذجي لمدة شهر.", category: "art-exhibition", venue: "katara", dayOffset: -5, days: 35, startHour: 10, endHour: 20, priceMin: null, priceMax: null, isFree: true, family: true, indoor: true },
  { slug: "sample-souq-storytelling", en: "Souq Storytelling Evenings (Sample)", ar: "أمسيات الحكايات في السوق (نموذج)", descEn: "Sample children's storytelling sessions in Arabic and English.", descAr: "جلسات حكايات نموذجية للأطفال بالعربية والإنجليزية.", category: "family-ent", venue: "souq-waqif", dayOffset: 1, days: 6, startHour: 18, endHour: 20, priceMin: null, priceMax: null, isFree: true, family: true, indoor: false },
  { slug: "sample-padel-open", en: "Doha Padel & Tennis Open (Sample)", ar: "بطولة الدوحة المفتوحة للبادل والتنس (نموذج)", descEn: "Sample racquet sports tournament.", descAr: "بطولة نموذجية لرياضات المضرب.", category: "tennis", venue: "khalifa-stadium", dayOffset: 20, days: 5, startHour: 15, endHour: 22, priceMin: 30, priceMax: 150, isFree: false, family: true, indoor: false },
  { slug: "sample-past-jazz-night", en: "Jazz by the Bay (Sample, past)", ar: "جاز على الخليج (نموذج، منتهية)", descEn: "Sample completed event kept for history.", descAr: "فعالية نموذجية منتهية محفوظة في السجل.", category: "live-music", venue: "doha-corniche", dayOffset: -10, days: 1, startHour: 20, endHour: 23, priceMin: 100, priceMax: 100, isFree: false, family: false, indoor: false },
];
