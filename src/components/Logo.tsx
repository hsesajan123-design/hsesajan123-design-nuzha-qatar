/** NUZHA | نُزْهَة wordmark with an arch-and-sun mark inspired by Qatari architecture and desert dunes. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M8 44V22C8 12.6 15.2 5 24 5s16 7.6 16 17v22" fill="none" stroke="#b08d4a" strokeWidth="2.2" />
      <circle cx="24" cy="25" r="6.5" fill="#b8653f" />
      <path d="M8 36c5.5-4.5 10.5-4.5 16-1.5S34.5 39 40 34.5V44H8z" fill="#4a3426" />
      <path d="M8 39.5c6-3.2 11-2.6 16 0s10.5 2.8 16-.6" fill="none" stroke="#dcc49d" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({ lang, className = "" }: { lang: "en" | "ar"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="NUZHA QATAR – نُزْهَة قطر">
      <LogoMark />
      <span className="flex items-baseline gap-2 leading-none" dir="ltr">
        <span className="font-[family-name:var(--font-cormorant)] text-[1.6rem] font-semibold tracking-[0.18em] text-date-700">NUZHA</span>
        <span className="h-5 w-px self-center bg-gold-400" />
        <span className="font-[family-name:var(--font-amiri)] text-[1.35rem] text-terracotta-600" lang="ar">نُزْهَة</span>
      </span>
      <span className="sr-only">{lang === "ar" ? "نُزهة قطر" : "NUZHA Qatar"}</span>
    </span>
  );
}
