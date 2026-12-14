/**
 * Built-in vector illustrations used until licensed Qatar photography is uploaded in the admin.
 * Calm, flat, golden-hour palette – no stock photos are bundled, so there are no licensing issues.
 */
export type ArtKind = "souq" | "pearl" | "culture" | "city" | "museum" | "corniche" | "beach" | "desert" | "island" | "fort" | "hero";

const SKY: Record<string, [string, string]> = {
  desert: ["#f3d9b1", "#e9b98a"], hero: ["#f6e2c2", "#e7b585"], beach: ["#f1e6d2", "#d9c7a6"], island: ["#efe4d0", "#d6c3a0"],
  city: ["#efe3cf", "#dfc39d"], pearl: ["#f2e7d4", "#e3c9a2"], souq: ["#f0dcc0", "#ddb98d"], culture: ["#f1e2c9", "#dcbf95"],
  museum: ["#efe5d5", "#d9c6a8"], corniche: ["#f1e4cf", "#dcc29b"], fort: ["#f2dfc3", "#dbb98c"],
};

export function Artwork({ kind, className = "", title }: { kind: ArtKind; className?: string; title?: string }) {
  const [top, bottom] = SKY[kind] ?? SKY.desert;
  const id = `g-${kind}`;
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill={`url(#${id})`} />
      <circle cx={kind === "hero" ? 560 : 610} cy={kind === "hero" ? 250 : 170} r={kind === "hero" ? 92 : 64} fill="#f7c98e" opacity="0.85" />
      <circle cx={kind === "hero" ? 560 : 610} cy={kind === "hero" ? 250 : 170} r={kind === "hero" ? 58 : 40} fill="#e9a364" opacity="0.9" />
      {scene(kind)}
    </svg>
  );
}

function dunes(base = 330) {
  return (
    <>
      <path d={`M0 ${base}C140 ${base - 60} 260 ${base - 50} 380 ${base - 10}S640 ${base + 10} 800 ${base - 70}V500H0Z`} fill="#d9a66f" />
      <path d={`M0 ${base + 60}C160 ${base + 10} 330 ${base + 30} 470 ${base + 70}S700 ${base + 70} 800 ${base + 30}V500H0Z`} fill="#c68a55" />
      <path d={`M0 ${base + 120}C200 ${base + 80} 420 ${base + 110} 800 ${base + 90}V500H0Z`} fill="#a86b3f" />
    </>
  );
}

function sea(y = 360) {
  return (
    <>
      <rect y={y} width="800" height={500 - y} fill="#9fb3ad" />
      <path d={`M0 ${y + 20}h800M60 ${y + 50}h300M420 ${y + 70}h320`} stroke="#c9d6cf" strokeWidth="3" opacity="0.6" />
    </>
  );
}

function skyline(color = "#6b4a35", y = 360) {
  const b = [[60, 120, 34], [104, 170, 28], [140, 210, 24], [176, 150, 36], [222, 250, 22], [252, 190, 30], [292, 140, 26], [330, 230, 34], [374, 160, 22], [404, 200, 30]];
  return (
    <g fill={color}>
      {b.map(([x, h, w]) => <rect key={x} x={x} y={y - h} width={w} height={h} rx="3" />)}
      <path d={`M226 ${y - 250}l11-30 11 30z`} />
    </g>
  );
}

function scene(kind: ArtKind) {
  switch (kind) {
    case "hero":
    case "desert":
      return (
        <>
          {dunes(kind === "hero" ? 340 : 320)}
          <g fill="#4a3426" opacity="0.85">
            <path d="M150 392c4-14 10-20 18-20s10 6 16 6 8-10 14-10 9 10 9 24h-4l-2-9-4 9h-4l-2-10-10 0-3 10h-4l-1-10-6 0-2 10h-4z" />
            <path d="M220 400c3-11 8-16 14-16s8 5 12 5 6-8 11-8 7 8 7 19h-3l-2-7-3 7h-3l-1-8-8 0-2 8h-3l-1-8-5 0-1 8h-3z" />
          </g>
        </>
      );
    case "beach":
    case "island":
      return (
        <>
          {sea(330)}
          <ellipse cx="420" cy="360" rx="190" ry="26" fill="#e7cfa4" />
          <g stroke="#4a3426" strokeWidth="6" fill="none"><path d="M430 350c-4-60 6-100 30-130" /></g>
          <g fill="#6b7c55"><path d="M460 220c-40-10-70 4-90 30 30-14 60-14 90-30zM460 220c20-30 50-40 90-30-36 4-62 16-90 30zM460 220c-6-34 4-58 30-74-10 24-18 48-30 74z" /></g>
          <rect y="400" width="800" height="100" fill="#e2c799" />
        </>
      );
    case "city":
    case "pearl":
    case "corniche":
      return (
        <>
          {skyline(kind === "pearl" ? "#9c5133" : "#6b4a35", 360)}
          {sea(360)}
          <path d="M520 405c20-30 70-30 92 0z" fill="#4a3426" />
          <path d="M566 405V350l34 40z" fill="#faf6ee" opacity="0.9" />
        </>
      );
    case "souq":
      return (
        <>
          <rect y="300" width="800" height="200" fill="#c99c69" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${70 + i * 180} 0)`}>
              <rect x="0" y="210" width="150" height="190" fill="#d9b48a" />
              <path d="M30 400v-90a45 45 0 0 1 90 0v90z" fill="#7d3f27" />
              <rect x="20" y="230" width="110" height="14" fill="#a86b3f" />
              <circle cx="75" cy="285" r="6" fill="#f7c98e" />
            </g>
          ))}
          <rect y="400" width="800" height="100" fill="#a86b3f" />
        </>
      );
    case "culture":
    case "museum":
      return (
        <>
          {dunes(370)}
          <g fill={kind === "museum" ? "#efe3cf" : "#e4ccaa"} stroke="#8e7038" strokeWidth="2">
            <path d="M200 380c20-70 100-90 150-60 30-50 110-50 140 0 40-30 110-10 120 60z" />
            <path d="M300 380c10-40 60-55 90-36 20-30 70-28 86 0" fill="none" />
          </g>
        </>
      );
    case "fort":
      return (
        <>
          {dunes(360)}
          <g fill="#c9a676" stroke="#8e7038" strokeWidth="2">
            <rect x="270" y="250" width="260" height="140" />
            <rect x="250" y="220" width="50" height="170" />
            <rect x="500" y="220" width="50" height="170" />
            <path d="M380 390v-60a20 20 0 0 1 40 0v60z" fill="#7d3f27" />
          </g>
        </>
      );
  }
}

/** Show an uploaded image if present, otherwise the illustration encoded as `art:<kind>`. */
export function Visual({ src, alt, fallback, className = "" }: { src?: string | null; alt: string; fallback: ArtKind; className?: string }) {
  if (src && /^https:\/\//.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />;
  }
  const kind = (src?.startsWith("art:") ? src.slice(4) : fallback) as ArtKind;
  return <Artwork kind={kind} className={className} title={alt} />;
}
