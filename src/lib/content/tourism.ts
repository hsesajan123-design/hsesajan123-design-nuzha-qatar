/**
 * Qatar tourism destinations (real places).
 * Descriptions are general and factual. Entry fees, opening hours and booking rules change,
 * so the site always tells visitors to confirm them on the official website before visiting.
 * Coordinates are approximate.
 */
export interface Destination {
  slug: string;
  en: string;
  ar: string;
  area: string;
  lat: number;
  lng: number;
  summaryEn: string;
  summaryAr: string;
  descEn: string;
  descAr: string;
  attractionsEn: string[];
  attractionsAr: string[];
  experiencesEn: string[];
  experiencesAr: string[];
  visitorTypes: string[];
  durationEn: string;
  durationAr: string;
  officialUrl: string;
  /** null = check official site; true only where entry to the public area is generally free. */
  isFree: boolean | null;
  categories: string[];
  featured: boolean;
  /** Illustration palette for the built-in artwork until licensed photography is uploaded. */
  art: "souq" | "pearl" | "culture" | "city" | "museum" | "corniche" | "beach" | "desert" | "island" | "fort";
}

export const TOURISM_CATEGORIES = [
  { code: "heritage", en: "Arabian Heritage", ar: "التراث العربي", descEn: "Souqs, forts and the story of Qatar's pearl-diving past.", descAr: "الأسواق والقلاع وحكاية ماضي قطر مع الغوص على اللؤلؤ." },
  { code: "modern-doha", en: "Modern Doha", ar: "الدوحة الحديثة", descEn: "Skylines, marinas and the smart city of tomorrow.", descAr: "ناطحات السحاب والمراسي ومدينة المستقبل الذكية." },
  { code: "desert", en: "Desert Adventures", ar: "مغامرات الصحراء", descEn: "Dune bashing, sandboarding and nights under the stars.", descAr: "التطعيس والتزلج على الرمال وليالٍ تحت النجوم." },
  { code: "beach", en: "Beach Escapes", ar: "ملاذات الشواطئ", descEn: "Calm Gulf waters, islands and resort beaches.", descAr: "مياه الخليج الهادئة والجزر وشواطئ المنتجعات." },
  { code: "family", en: "Family Activities", ar: "أنشطة عائلية", descEn: "Parks, museums and days out the whole family will enjoy.", descAr: "حدائق ومتاحف ونزهات تستمتع بها العائلة بأكملها." },
  { code: "luxury", en: "Luxury Experiences", ar: "تجارب فاخرة", descEn: "Island resorts, fine dining and private yacht days.", descAr: "منتجعات الجزر والمطاعم الراقية ورحلات اليخوت الخاصة." },
  { code: "culture", en: "Cultural Experiences", ar: "تجارب ثقافية", descEn: "World-class museums, galleries and performances.", descAr: "متاحف ومعارض وعروض عالمية المستوى." },
  { code: "free", en: "Free Things to Do in Qatar", ar: "أنشطة مجانية في قطر", descEn: "Promenades, public beaches and souqs with no entry fee.", descAr: "ممشى الكورنيش والشواطئ العامة والأسواق بدون رسوم دخول." },
] as const;

export const DESTINATIONS: Destination[] = [
  {
    slug: "souq-waqif", en: "Souq Waqif", ar: "سوق واقف", area: "msheireb", lat: 25.2867, lng: 51.5333,
    summaryEn: "Doha's atmospheric old market of spices, perfumes, falcons and lantern-lit lanes.",
    summaryAr: "سوق الدوحة العريق بتوابله وعطوره وصقوره وأزقته المضاءة بالفوانيس.",
    descEn: "Rebuilt in traditional style on the site of a historic trading market, Souq Waqif is a maze of alleys selling spices, textiles, perfumes and crafts. In the evening the souq fills with diners and families, and the nearby Falcon Souq offers a glimpse of a cherished Qatari tradition.",
    descAr: "أُعيد بناء سوق واقف بالطراز التقليدي في موقع سوق تجاري تاريخي، وهو متاهة من الأزقة التي تبيع التوابل والأقمشة والعطور والحرف اليدوية. في المساء يمتلئ السوق بالزوار والعائلات، ويقدم سوق الصقور القريب لمحة عن تقليد قطري عريق.",
    attractionsEn: ["Spice and perfume alleys", "Falcon Souq", "Traditional restaurants and cafés", "Evening street performers"],
    attractionsAr: ["أزقة التوابل والعطور", "سوق الصقور", "مطاعم ومقاهٍ تقليدية", "عروض الشارع المسائية"],
    experiencesEn: ["Evening stroll and dinner", "Shopping for oud and spices", "Photography of heritage architecture"],
    experiencesAr: ["نزهة وعشاء مسائي", "التسوق للعود والتوابل", "تصوير العمارة التراثية"],
    visitorTypes: ["families", "couples", "culture", "budget"], durationEn: "2–3 hours", durationAr: "2–3 ساعات",
    officialUrl: "https://visitqatar.com/", isFree: true, categories: ["heritage", "free", "family", "culture"], featured: true, art: "souq",
  },
  {
    slug: "the-pearl-qatar", en: "The Pearl-Qatar", ar: "اللؤلؤة - قطر", area: "the-pearl", lat: 25.368, lng: 51.551,
    summaryEn: "An island district of marinas, Mediterranean-style promenades and waterfront dining.",
    summaryAr: "منطقة جزرية من المراسي والممشى المتوسطي والمطاعم المطلة على الماء.",
    descEn: "Built on reclaimed land off the coast of Doha, The Pearl-Qatar combines residential towers, yacht marinas and colourful quarters such as Qanat Quartier. It is a popular place for a relaxed walk, boutique shopping and dinner by the water.",
    descAr: "بُنيت اللؤلؤة - قطر على أرض مستصلحة قبالة ساحل الدوحة، وتجمع بين الأبراج السكنية ومراسي اليخوت والأحياء الملونة مثل قناة كوارتييه. إنها وجهة مفضلة للتنزه الهادئ والتسوق والعشاء على الواجهة البحرية.",
    attractionsEn: ["Porto Arabia marina", "Qanat Quartier", "Waterfront restaurants", "Boutique shopping"],
    attractionsAr: ["مارينا بورتو أرابيا", "قناة كوارتييه", "مطاعم على الواجهة البحرية", "متاجر البوتيك"],
    experiencesEn: ["Sunset marina walk", "Café hopping", "Yacht and boat trips"],
    experiencesAr: ["نزهة الغروب في المارينا", "التنقل بين المقاهي", "رحلات اليخوت والقوارب"],
    visitorTypes: ["couples", "families", "luxury"], durationEn: "2–4 hours", durationAr: "2–4 ساعات",
    officialUrl: "https://visitqatar.com/", isFree: true, categories: ["modern-doha", "luxury", "free"], featured: true, art: "pearl",
  },
  {
    slug: "katara-cultural-village", en: "Katara Cultural Village", ar: "الحي الثقافي كتارا", area: "west-bay", lat: 25.36, lng: 51.526,
    summaryEn: "A seaside cultural district with an amphitheatre, galleries, mosques and a public beach.",
    summaryAr: "حي ثقافي ساحلي يضم مسرحاً مكشوفاً ومعارض ومساجد وشاطئاً عاماً.",
    descEn: "Katara brings together architecture inspired by the region, an open-air amphitheatre, galleries and the Katara Beach. It hosts many of Qatar's festivals and cultural events through the year.",
    descAr: "يجمع كتارا بين العمارة المستوحاة من المنطقة والمسرح المكشوف والمعارض وشاطئ كتارا، ويستضيف كثيراً من مهرجانات قطر وفعالياتها الثقافية على مدار العام.",
    attractionsEn: ["Katara Amphitheatre", "Katara Beach", "Galleries and exhibitions", "Pigeon towers and mosques"],
    attractionsAr: ["مسرح كتارا المكشوف", "شاطئ كتارا", "المعارض الفنية", "أبراج الحمام والمساجد"],
    experiencesEn: ["Festival evenings", "Beach afternoon", "Art galleries"],
    experiencesAr: ["أمسيات المهرجانات", "عصرية على الشاطئ", "المعارض الفنية"],
    visitorTypes: ["families", "couples", "culture"], durationEn: "2–4 hours", durationAr: "2–4 ساعات",
    officialUrl: "https://www.katara.net/", isFree: null, categories: ["culture", "beach", "family", "heritage"], featured: true, art: "culture",
  },
  {
    slug: "lusail-city", en: "Lusail City", ar: "مدينة لوسيل", area: "lusail", lat: 25.41, lng: 51.52,
    summaryEn: "Qatar's newest city, home to Lusail Stadium, the boulevard and marina promenade.",
    summaryAr: "أحدث مدن قطر، موطن استاد لوسيل والبوليفارد وممشى المارينا.",
    descEn: "Lusail is a planned waterfront city north of Doha. Visitors come for Lusail Stadium, the Lusail Boulevard with its seasonal events, the marina promenade and Place Vendôme shopping.",
    descAr: "لوسيل مدينة ساحلية مخططة شمال الدوحة. يقصدها الزوار لاستاد لوسيل وبوليفارد لوسيل بفعالياته الموسمية وممشى المارينا والتسوق في بلاس فاندوم.",
    attractionsEn: ["Lusail Stadium", "Lusail Boulevard", "Lusail Marina Promenade", "Place Vendôme"],
    attractionsAr: ["استاد لوسيل", "بوليفارد لوسيل", "ممشى مارينا لوسيل", "بلاس فاندوم"],
    experiencesEn: ["Match days and concerts", "Boulevard evening walk", "Shopping"],
    experiencesAr: ["أيام المباريات والحفلات", "نزهة مسائية في البوليفارد", "التسوق"],
    visitorTypes: ["families", "couples", "luxury"], durationEn: "Half day", durationAr: "نصف يوم",
    officialUrl: "https://visitqatar.com/", isFree: true, categories: ["modern-doha", "family", "free"], featured: true, art: "city",
  },
  {
    slug: "national-museum-of-qatar", en: "National Museum of Qatar", ar: "متحف قطر الوطني", area: "corniche", lat: 25.288, lng: 51.5486,
    summaryEn: "A desert-rose-inspired landmark telling the story of Qatar and its people.",
    summaryAr: "معلم مستوحى من وردة الصحراء يروي قصة قطر وشعبها.",
    descEn: "Designed by Jean Nouvel and inspired by the desert rose crystal, the National Museum of Qatar takes visitors through the country's geology, heritage and modern history, surrounding the restored historic palace of Sheikh Abdullah bin Jassim Al Thani.",
    descAr: "صممه جان نوفيل مستوحياً شكل وردة الصحراء، ويأخذ متحف قطر الوطني الزوار في رحلة عبر جيولوجيا البلاد وتراثها وتاريخها الحديث، محيطاً بالقصر التاريخي المرمم للشيخ عبدالله بن جاسم آل ثاني.",
    attractionsEn: ["Permanent galleries", "Historic palace", "Museum shop and café"],
    attractionsAr: ["القاعات الدائمة", "القصر التاريخي", "متجر المتحف والمقهى"],
    experiencesEn: ["Guided gallery visit", "Architecture photography"],
    experiencesAr: ["زيارة إرشادية للقاعات", "تصوير العمارة"],
    visitorTypes: ["families", "culture", "couples"], durationEn: "2–3 hours", durationAr: "2–3 ساعات",
    officialUrl: "https://qm.org.qa/", isFree: null, categories: ["culture", "heritage", "family"], featured: true, art: "museum",
  },
  {
    slug: "museum-of-islamic-art", en: "Museum of Islamic Art", ar: "متحف الفن الإسلامي", area: "corniche", lat: 25.2958, lng: 51.5392,
    summaryEn: "I. M. Pei's waterfront masterpiece with a world-renowned Islamic art collection.",
    summaryAr: "تحفة آي. إم. بي على الواجهة البحرية بمجموعة فن إسلامي ذات شهرة عالمية.",
    descEn: "The Museum of Islamic Art holds manuscripts, ceramics, metalwork and textiles spanning centuries and continents. The surrounding MIA Park offers skyline views across the bay.",
    descAr: "يضم متحف الفن الإسلامي مخطوطات وخزفيات ومشغولات معدنية ومنسوجات تمتد عبر قرون وقارات، وتوفر حديقة المتحف المحيطة إطلالات على أفق المدينة عبر الخليج.",
    attractionsEn: ["Permanent collection", "MIA Park", "Skyline views"],
    attractionsAr: ["المجموعة الدائمة", "حديقة متحف الفن الإسلامي", "إطلالات على الأفق"],
    experiencesEn: ["Gallery visit", "Picnic in MIA Park"],
    experiencesAr: ["زيارة المعرض", "نزهة في حديقة المتحف"],
    visitorTypes: ["culture", "couples", "families"], durationEn: "2–3 hours", durationAr: "2–3 ساعات",
    officialUrl: "https://qm.org.qa/", isFree: null, categories: ["culture", "heritage"], featured: true, art: "museum",
  },
  {
    slug: "doha-corniche", en: "Doha Corniche", ar: "كورنيش الدوحة", area: "corniche", lat: 25.302, lng: 51.525,
    summaryEn: "A palm-lined waterfront promenade curving around Doha Bay.",
    summaryAr: "ممشى ساحلي تحفه أشجار النخيل يلتف حول خليج الدوحة.",
    descEn: "The Corniche runs along Doha Bay between the old city and West Bay. It is ideal for walking, cycling and watching traditional dhow boats against the skyline, especially at sunset.",
    descAr: "يمتد الكورنيش على طول خليج الدوحة بين المدينة القديمة والخليج الغربي، وهو مثالي للمشي وركوب الدراجات ومشاهدة المراكب التقليدية أمام الأفق، خاصة عند الغروب.",
    attractionsEn: ["Dhow harbour", "Skyline views", "Walking and cycling paths"],
    attractionsAr: ["ميناء المراكب التقليدية", "إطلالات على الأفق", "مسارات المشي والدراجات"],
    experiencesEn: ["Sunset walk", "Dhow cruise", "Morning jog"],
    experiencesAr: ["نزهة الغروب", "رحلة بالمركب التقليدي", "ركض صباحي"],
    visitorTypes: ["families", "couples", "budget"], durationEn: "1–2 hours", durationAr: "1–2 ساعة",
    officialUrl: "https://visitqatar.com/", isFree: true, categories: ["free", "modern-doha", "family"], featured: false, art: "corniche",
  },
  {
    slug: "msheireb-downtown-doha", en: "Msheireb Downtown Doha", ar: "مشيرب قلب الدوحة", area: "msheireb", lat: 25.286, lng: 51.526,
    summaryEn: "A sustainable smart-city quarter with heritage house museums and cafés.",
    summaryAr: "حي مدينة ذكية مستدام يضم متاحف البيوت التراثية والمقاهي.",
    descEn: "Msheireb Downtown Doha reimagines the old city centre with modern architecture rooted in Qatari tradition. The Msheireb Museums, set in four restored heritage houses, tell stories of Doha's social history.",
    descAr: "يعيد مشيرب قلب الدوحة تصور وسط المدينة القديم بعمارة حديثة متجذرة في التقاليد القطرية، وتروي متاحف مشيرب في أربعة بيوت تراثية مرممة قصص التاريخ الاجتماعي للدوحة.",
    attractionsEn: ["Msheireb Museums", "Barahat Msheireb square", "Design cafés", "Galleria"],
    attractionsAr: ["متاحف مشيرب", "براحة مشيرب", "مقاهٍ عصرية", "الجاليريا"],
    experiencesEn: ["Heritage house museums", "Architecture walk", "Tram ride"],
    experiencesAr: ["متاحف البيوت التراثية", "جولة معمارية", "ركوب الترام"],
    visitorTypes: ["culture", "couples", "families"], durationEn: "2–3 hours", durationAr: "2–3 ساعات",
    officialUrl: "https://www.msheireb.com/", isFree: null, categories: ["modern-doha", "culture", "heritage"], featured: false, art: "city",
  },
  {
    slug: "sealine-beach", en: "Sealine Beach", ar: "شاطئ سيلين", area: "sealine", lat: 24.88, lng: 51.505,
    summaryEn: "Where golden dunes roll down to the sea – the gateway to desert adventures.",
    summaryAr: "حيث تنحدر الكثبان الذهبية نحو البحر – بوابة مغامرات الصحراء.",
    descEn: "Around an hour south of Doha, Sealine is famous for towering sand dunes beside the sea. It is the starting point for dune bashing, camel rides, quad biking and trips to the Inland Sea with licensed operators.",
    descAr: "على بعد ساعة تقريباً جنوب الدوحة، تشتهر سيلين بكثبانها الرملية الشاهقة بجوار البحر، وهي نقطة الانطلاق للتطعيس وركوب الجمال والدراجات الرباعية والرحلات إلى البحر الداخلي مع مشغلين مرخصين.",
    attractionsEn: ["Sand dunes by the sea", "Camel rides", "Beach"],
    attractionsAr: ["كثبان رملية بجانب البحر", "ركوب الجمال", "الشاطئ"],
    experiencesEn: ["Dune bashing", "Sandboarding", "Desert sunset"],
    experiencesAr: ["التطعيس", "التزلج على الرمال", "غروب الصحراء"],
    visitorTypes: ["adventure", "families", "couples"], durationEn: "Half day", durationAr: "نصف يوم",
    officialUrl: "https://visitqatar.com/", isFree: null, categories: ["desert", "beach"], featured: true, art: "desert",
  },
  {
    slug: "khor-al-adaid", en: "Khor Al Adaid (Inland Sea)", ar: "خور العديد (البحر الداخلي)", area: "sealine", lat: 24.62, lng: 51.32,
    summaryEn: "A UNESCO-recognised natural reserve where the sea reaches deep into the desert.",
    summaryAr: "محمية طبيعية معترف بها من اليونسكو حيث يتوغل البحر في عمق الصحراء.",
    descEn: "Khor Al Adaid is one of the few places on Earth where the sea meets the desert this dramatically. Reachable only by 4x4 over the dunes, it is best visited with a licensed tour operator, often with an overnight desert camp.",
    descAr: "خور العديد من الأماكن القليلة على الأرض التي يلتقي فيها البحر بالصحراء بهذا الشكل المذهل. لا يمكن الوصول إليه إلا بسيارات الدفع الرباعي عبر الكثبان، ويُفضل زيارته مع مشغل سياحي مرخص، وغالباً مع مبيت في مخيم صحراوي.",
    attractionsEn: ["Inland Sea lagoon", "Dune crossings", "Overnight desert camps"],
    attractionsAr: ["بحيرة البحر الداخلي", "عبور الكثبان", "مخيمات المبيت الصحراوية"],
    experiencesEn: ["4x4 desert safari", "Swimming in the Inland Sea", "Stargazing"],
    experiencesAr: ["سفاري الصحراء بالدفع الرباعي", "السباحة في البحر الداخلي", "مراقبة النجوم"],
    visitorTypes: ["adventure", "couples", "families"], durationEn: "Half day to overnight", durationAr: "من نصف يوم إلى مبيت",
    officialUrl: "https://visitqatar.com/", isFree: null, categories: ["desert", "beach", "luxury"], featured: true, art: "desert",
  },
  {
    slug: "banana-island", en: "Banana Island", ar: "جزيرة البنانا", area: "corniche", lat: 25.2918, lng: 51.616,
    summaryEn: "A crescent-shaped island resort a short boat ride from Doha.",
    summaryAr: "منتجع جزيرة على شكل هلال على بعد رحلة قصيرة بالقارب من الدوحة.",
    descEn: "Banana Island is a resort island off Doha's coast reached by ferry. Visitors come for beaches, water sports and spa days, either as overnight guests or on a day pass where offered.",
    descAr: "جزيرة البنانا منتجع قبالة ساحل الدوحة يُصل إليه بالعبّارة. يقصدها الزوار للشواطئ والرياضات المائية وأيام السبا، سواء بالإقامة أو بتذكرة يومية عند توفرها.",
    attractionsEn: ["Private beaches", "Water sports", "Spa"],
    attractionsAr: ["شواطئ خاصة", "رياضات مائية", "سبا"],
    experiencesEn: ["Day pass", "Romantic stay", "Water sports"],
    experiencesAr: ["تذكرة يومية", "إقامة رومانسية", "رياضات مائية"],
    visitorTypes: ["luxury", "couples", "families"], durationEn: "Full day", durationAr: "يوم كامل",
    officialUrl: "https://visitqatar.com/", isFree: false, categories: ["beach", "luxury"], featured: false, art: "island",
  },
  {
    slug: "al-zubarah", en: "Al Zubarah Archaeological Site", ar: "موقع الزبارة الأثري", area: "north", lat: 25.978, lng: 51.029,
    summaryEn: "Qatar's UNESCO World Heritage Site – a once-thriving pearling town and its fort.",
    summaryAr: "موقع التراث العالمي لليونسكو في قطر – مدينة لؤلؤ مزدهرة سابقاً وقلعتها.",
    descEn: "Al Zubarah on the north-west coast was an important pearling and trading town in the 18th and 19th centuries. The excavated town and the restored Al Zubarah Fort make a rewarding day trip from Doha.",
    descAr: "كانت الزبارة على الساحل الشمالي الغربي مدينة مهمة لصيد اللؤلؤ والتجارة في القرنين الثامن عشر والتاسع عشر، وتشكل المدينة المنقب عنها وقلعة الزبارة المرممة رحلة يومية مجزية من الدوحة.",
    attractionsEn: ["Al Zubarah Fort", "Excavated town", "Coastal landscape"],
    attractionsAr: ["قلعة الزبارة", "المدينة المنقب عنها", "المشهد الساحلي"],
    experiencesEn: ["Heritage day trip", "History and photography"],
    experiencesAr: ["رحلة تراثية ليوم واحد", "التاريخ والتصوير"],
    visitorTypes: ["culture", "families", "adventure"], durationEn: "Half day incl. driving", durationAr: "نصف يوم مع القيادة",
    officialUrl: "https://qm.org.qa/", isFree: null, categories: ["heritage", "culture"], featured: false, art: "fort",
  },
];
