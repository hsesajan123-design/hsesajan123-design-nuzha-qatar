/** Editorial weekend collections. Itineraries are suggestions only – never bookings. */
export interface Getaway {
  slug: string;
  en: string;
  ar: string;
  introEn: string;
  introAr: string;
  art: "souq" | "pearl" | "culture" | "city" | "museum" | "corniche" | "beach" | "desert" | "island" | "fort";
  hotelSearch: { destination: string; type?: string; amen?: string; sort?: string; max?: number; adults?: number; children?: number };
  eventGroup?: string;
  eventFamily?: boolean;
  destinations: string[];
  days: { en: string[]; ar: string[] }[];
}

export const GETAWAYS: Getaway[] = [
  {
    slug: "weekend-in-doha", en: "Weekend in Doha", ar: "عطلة نهاية الأسبوع في الدوحة", art: "city",
    introEn: "Souqs, museums and skyline sunsets – the classic first Doha weekend.", introAr: "الأسواق والمتاحف وغروب الشمس على الأفق – عطلة الدوحة الكلاسيكية الأولى.",
    hotelSearch: { destination: "msheireb", sort: "value" }, destinations: ["souq-waqif", "museum-of-islamic-art", "doha-corniche", "msheireb-downtown-doha"],
    days: [
      { en: ["Afternoon at the Museum of Islamic Art and MIA Park", "Sunset walk along the Corniche", "Dinner in Souq Waqif"], ar: ["عصرية في متحف الفن الإسلامي وحديقته", "نزهة الغروب على الكورنيش", "عشاء في سوق واقف"] },
      { en: ["Morning at Msheireb Museums", "Lunch in Msheireb Downtown", "Evening at Katara or The Pearl"], ar: ["صباح في متاحف مشيرب", "غداء في مشيرب قلب الدوحة", "مساء في كتارا أو اللؤلؤة"] },
    ],
  },
  {
    slug: "desert-escape", en: "Desert Escape", ar: "هروب إلى الصحراء", art: "desert",
    introEn: "Dunes that roll into the sea, a night in a desert camp and the Inland Sea at dawn.", introAr: "كثبان تنحدر نحو البحر وليلة في مخيم صحراوي والبحر الداخلي عند الفجر.",
    hotelSearch: { destination: "sealine", sort: "value" }, eventGroup: "tourism", destinations: ["sealine-beach", "khor-al-adaid"],
    days: [
      { en: ["Drive to Sealine (about 1 hour from Doha)", "Licensed dune-bashing tour to Khor Al Adaid", "Dinner and stargazing at camp"], ar: ["القيادة إلى سيلين (حوالي ساعة من الدوحة)", "جولة تطعيس مرخصة إلى خور العديد", "عشاء ومراقبة النجوم في المخيم"] },
      { en: ["Sunrise over the Inland Sea", "Swim and relax on the beach", "Return to Doha via Al Wakrah souq"], ar: ["شروق الشمس على البحر الداخلي", "سباحة واسترخاء على الشاطئ", "العودة إلى الدوحة عبر سوق الوكرة"] },
    ],
  },
  {
    slug: "luxury-beach-stay", en: "Luxury Beach Stay", ar: "إقامة شاطئية فاخرة", art: "island",
    introEn: "Island resorts, private beaches and spa afternoons.", introAr: "منتجعات الجزر والشواطئ الخاصة وأمسيات السبا.",
    hotelSearch: { destination: "doha", type: "beachfront", sort: "luxury" }, destinations: ["banana-island", "the-pearl-qatar", "katara-cultural-village"],
    days: [
      { en: ["Check in to a beachfront resort", "Spa treatment", "Waterfront dinner at The Pearl"], ar: ["تسجيل الوصول في منتجع شاطئي", "جلسة سبا", "عشاء على الواجهة البحرية في اللؤلؤة"] },
      { en: ["Morning swim and water sports", "Afternoon at Katara Beach", "Sunset dhow cruise"], ar: ["سباحة صباحية ورياضات مائية", "عصرية على شاطئ كتارا", "رحلة بالمركب التقليدي عند الغروب"] },
    ],
  },
  {
    slug: "family-weekend", en: "Family Weekend", ar: "عطلة عائلية", art: "corniche",
    introEn: "Pools, parks, museums and family-friendly events.", introAr: "مسابح وحدائق ومتاحف وفعاليات مناسبة للعائلات.",
    hotelSearch: { destination: "doha", type: "family", amen: "pool", adults: 2, children: 2 }, eventFamily: true, destinations: ["national-museum-of-qatar", "lusail-city", "katara-cultural-village"],
    days: [
      { en: ["National Museum of Qatar", "Hotel pool time", "Family dinner at Lusail Boulevard"], ar: ["متحف قطر الوطني", "وقت في مسبح الفندق", "عشاء عائلي في بوليفارد لوسيل"] },
      { en: ["A family-friendly event from our calendar", "Picnic in MIA Park", "Evening at Katara"], ar: ["فعالية مناسبة للعائلات من تقويمنا", "نزهة في حديقة متحف الفن الإسلامي", "مساء في كتارا"] },
    ],
  },
  {
    slug: "romantic-getaway", en: "Romantic Getaway", ar: "عطلة رومانسية", art: "pearl",
    introEn: "Boutique hotels, marina sunsets and candlelit dinners.", introAr: "فنادق بوتيك وغروب على المارينا وعشاء على ضوء الشموع.",
    hotelSearch: { destination: "doha", type: "romantic", sort: "rating", adults: 2 }, destinations: ["the-pearl-qatar", "souq-waqif", "khor-al-adaid"],
    days: [
      { en: ["Check in to a boutique or island hotel", "Sunset at Porto Arabia marina", "Dinner in Qanat Quartier"], ar: ["تسجيل الوصول في فندق بوتيك أو جزيرة", "الغروب في مارينا بورتو أرابيا", "عشاء في قناة كوارتييه"] },
      { en: ["Slow breakfast", "Souq Waqif stroll for oud and spices", "Optional desert camp night"], ar: ["إفطار هادئ", "جولة في سوق واقف للعود والتوابل", "ليلة اختيارية في مخيم صحراوي"] },
    ],
  },
  {
    slug: "budget-staycation", en: "Budget Staycation", ar: "إقامة اقتصادية", art: "souq",
    introEn: "Great-value stays and the best free things to do.", introAr: "إقامات بقيمة رائعة وأفضل الأنشطة المجانية.",
    hotelSearch: { destination: "doha", type: "budget", sort: "cheapest", max: 350 }, destinations: ["doha-corniche", "souq-waqif", "lusail-city"],
    days: [
      { en: ["Walk the Corniche", "Free evening in Souq Waqif", "Street food dinner"], ar: ["المشي على الكورنيش", "أمسية مجانية في سوق واقف", "عشاء من أطعمة الشارع"] },
      { en: ["Free event from our calendar", "Lusail Boulevard evening", "Public beach afternoon"], ar: ["فعالية مجانية من تقويمنا", "أمسية في بوليفارد لوسيل", "عصرية على شاطئ عام"] },
    ],
  },
  {
    slug: "cultural-weekend", en: "Cultural Weekend", ar: "عطلة ثقافية", art: "museum",
    introEn: "World-class museums, heritage sites and performances.", introAr: "متاحف عالمية ومواقع تراثية وعروض فنية.",
    hotelSearch: { destination: "msheireb", sort: "rating" }, eventGroup: "cultural", destinations: ["museum-of-islamic-art", "national-museum-of-qatar", "al-zubarah", "katara-cultural-village"],
    days: [
      { en: ["National Museum of Qatar", "Museum of Islamic Art", "Performance at Katara"], ar: ["متحف قطر الوطني", "متحف الفن الإسلامي", "عرض في كتارا"] },
      { en: ["Day trip to Al Zubarah UNESCO site", "Return for dinner in Msheireb"], ar: ["رحلة يومية إلى موقع الزبارة (اليونسكو)", "العودة للعشاء في مشيرب"] },
    ],
  },
];
