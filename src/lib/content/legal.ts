/** Plain-language legal pages. Have them reviewed by a Qatar-qualified lawyer before launch. */
type Doc = { title: { en: string; ar: string }; sections: { h: { en: string; ar: string }; p: { en: string; ar: string } }[] };

export const LEGAL: Record<string, Doc> = {
  privacy: {
    title: { en: "Privacy Policy", ar: "سياسة الخصوصية" },
    sections: [
      { h: { en: "What we collect", ar: "ما الذي نجمعه" }, p: { en: "You can use NUZHA without an account. We do not ask for your name, email or payment details. Favourites and your trip plan are stored only in your own browser (local storage). Our servers record standard technical logs (IP address, browser type, pages requested) for security and to prevent abuse, and we count anonymous clicks to booking partners.", ar: "يمكنك استخدام نُزهة دون حساب. لا نطلب اسمك أو بريدك الإلكتروني أو بيانات الدفع. تُحفظ المفضلة وخطة رحلتك في متصفحك فقط. تسجل خوادمنا سجلات تقنية قياسية (عنوان IP ونوع المتصفح والصفحات المطلوبة) للأمان ومنع إساءة الاستخدام، ونحتسب النقرات المجهولة إلى شركاء الحجز." } },
      { h: { en: "Booking partners", ar: "شركاء الحجز" }, p: { en: "When you choose 'View Deal' you leave NUZHA and go to the partner's website. Their own privacy policy applies there, and they may set cookies to credit NUZHA for the referral.", ar: "عند اختيار 'عرض الصفقة' تغادر نُزهة إلى موقع الشريك، وتنطبق سياسة الخصوصية الخاصة به، وقد يضع ملفات تعريف الارتباط لاحتساب الإحالة لنُزهة." } },
      { h: { en: "Cookies", ar: "ملفات تعريف الارتباط" }, p: { en: "We use one functional cookie to remember your language. Administrators receive a secure session cookie when they sign in. We do not use advertising cookies.", ar: "نستخدم ملف تعريف ارتباط وظيفياً واحداً لتذكر لغتك، ويحصل المسؤولون على ملف جلسة آمن عند تسجيل الدخول. لا نستخدم ملفات تعريف ارتباط إعلانية." } },
      { h: { en: "Your rights", ar: "حقوقك" }, p: { en: "NUZHA aims to comply with Qatar's Personal Data Privacy Protection Law (Law No. 13 of 2016). Contact us to ask what data we hold about you or to request deletion.", ar: "تسعى نُزهة للامتثال لقانون حماية خصوصية البيانات الشخصية في قطر (القانون رقم 13 لسنة 2016). تواصل معنا لمعرفة البيانات التي نحتفظ بها عنك أو لطلب حذفها." } },
    ],
  },
  terms: {
    title: { en: "Terms of Use", ar: "شروط الاستخدام" },
    sections: [
      { h: { en: "A free comparison service", ar: "خدمة مقارنة مجانية" }, p: { en: "NUZHA is free for visitors. We show information from booking partners and official sources to help you compare. We are not a travel agent and do not sell rooms or tickets.", ar: "نُزهة مجانية للزوار. نعرض معلومات من شركاء الحجز والمصادر الرسمية لمساعدتك على المقارنة. لسنا وكيل سفر ولا نبيع غرفاً أو تذاكر." } },
      { h: { en: "Prices and availability", ar: "الأسعار والتوفر" }, p: { en: "Prices and availability change constantly. The price, taxes and conditions shown on the partner's website at the time of booking are the ones that apply. We show when each price was last verified and never present stale prices as verified.", ar: "تتغير الأسعار والتوفر باستمرار. السعر والضرائب والشروط المعروضة على موقع الشريك وقت الحجز هي المعتمدة. نعرض وقت آخر تحقق من كل سعر ولا نعرض الأسعار القديمة على أنها مؤكدة." } },
      { h: { en: "Events", ar: "الفعاليات" }, p: { en: "Event details come from organisers and official sources and can change. Always confirm with the official ticket seller or organiser.", ar: "تأتي تفاصيل الفعاليات من المنظمين والمصادر الرسمية وقد تتغير. تأكد دائماً من بائع التذاكر الرسمي أو المنظم." } },
      { h: { en: "Suggested itineraries", ar: "البرامج المقترحة" }, p: { en: "Getaway itineraries are suggestions only and are not bookings.", ar: "برامج العطلات مقترحات فقط وليست حجوزات." } },
    ],
  },
  "affiliate-disclosure": {
    title: { en: "Affiliate Disclosure", ar: "الإفصاح عن الشراكات" },
    sections: [
      { h: { en: "How NUZHA is funded", ar: "كيف تُموَّل نُزهة" }, p: { en: "NUZHA may earn a commission when you book through links to authorised partners such as Booking.com, Agoda, Expedia, Hotels.com and Trip.com. You never pay more because of this.", ar: "قد تحصل نُزهة على عمولة عند الحجز عبر روابط شركاء معتمدين مثل Booking.com وAgoda وExpedia وHotels.com وTrip.com، ولا تدفع أكثر بسبب ذلك." } },
      { h: { en: "Rankings are independent", ar: "الترتيب مستقل" }, p: { en: "NUZHA Best Value rankings use price, guest rating, hotel quality, location, facilities and cancellation terms. Commission levels are not part of the ranking.", ar: "يعتمد ترتيب أفضل قيمة من نُزهة على السعر وتقييم الضيوف وجودة الفندق والموقع والمرافق وشروط الإلغاء، ولا تدخل العمولات في الترتيب." } },
      { h: { en: "Sponsored placements", ar: "المواضع الممولة" }, p: { en: "Paid placements for hotels, events or experiences are always marked 'Sponsored' and are never presented as Best Value picks.", ar: "تحمل المواضع المدفوعة للفنادق أو الفعاليات أو التجارب دائماً علامة 'إعلان ممول' ولا تُعرض كاختيارات أفضل قيمة." } },
    ],
  },
  "data-sources": {
    title: { en: "Data sources & accuracy", ar: "مصادر البيانات ودقتها" },
    sections: [
      { h: { en: "Hotels", ar: "الفنادق" }, p: { en: "Hotel information and prices come only from authorised partner APIs and affiliate feeds – never from unauthorised scraping. Hotel data is refreshed automatically every 12 hours, at 00:00 and 12:00 Qatar time, where each partner allows it. Each hotel shows 'Hotel information updated' and 'Price last verified' separately.", ar: "تأتي معلومات الفنادق وأسعارها فقط من واجهات برمجة وشبكات شركاء معتمدين – وليس من استخراج غير مصرح به. تُحدَّث بيانات الفنادق تلقائياً كل 12 ساعة، عند الساعة 00:00 و12:00 بتوقيت قطر، حيثما يسمح الشريك. يعرض كل فندق 'تحديث معلومات الفندق' و'آخر تحقق من السعر' بشكل منفصل." } },
      { h: { en: "Price labels", ar: "تسميات الأسعار" }, p: { en: "Recently verified: checked with the partner in the last 12 hours. Update pending: waiting for the next check. Price check failed: the last check failed, so the price may be out of date. Offer expired: no longer valid. Demo data: illustration only, not a real offer.", ar: "تم التحقق مؤخراً: تم التحقق لدى الشريك خلال 12 ساعة. بانتظار التحديث: بانتظار الفحص التالي. فشل التحقق: فشل آخر فحص وقد يكون السعر قديماً. انتهى العرض: لم يعد صالحاً. بيانات تجريبية: للتوضيح فقط وليست عرضاً حقيقياً." } },
      { h: { en: "Events", ar: "الفعاليات" }, p: { en: "Events come from official sources such as Visit Qatar, Qatar Museums, Katara, QNCC, DECC and Lusail International Circuit, through permitted feeds or manual verification by our editors. Sources are checked at least daily. Only approved events appear as confirmed listings, each with its source and last-verified date.", ar: "تأتي الفعاليات من مصادر رسمية مثل Visit Qatar ومتاحف قطر وكتارا ومركز قطر الوطني للمؤتمرات ومركز الدوحة للمعارض وحلبة لوسيل، عبر قنوات مسموح بها أو تحقق يدوي من محررينا. تُفحص المصادر يومياً على الأقل، ولا تظهر إلا الفعاليات المعتمدة كقوائم مؤكدة مع مصدرها وتاريخ آخر تحقق." } },
      { h: { en: "Images", ar: "الصور" }, p: { en: "We only use photographs we are licensed or authorised to use, credited where required. Until licensed photography is added, NUZHA uses its own illustrations.", ar: "نستخدم فقط الصور المرخصة أو المصرح بها مع ذكر المصدر عند الحاجة. وإلى حين إضافة صور مرخصة، تستخدم نُزهة رسوماتها الخاصة." } },
    ],
  },
};
