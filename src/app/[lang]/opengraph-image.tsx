import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "NUZHA QATAR – Discover. Compare. Escape.";

export default async function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 72, background: "linear-gradient(180deg,#f6e2c2 0%,#e7b585 60%,#c68a55 100%)", fontFamily: "serif" }}>
        <div style={{ position: "absolute", top: 90, right: 140, width: 220, height: 220, borderRadius: 220, background: "#e9a364", opacity: 0.9 }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 210, background: "#a86b3f" }} />
        <div style={{ display: "flex", fontSize: 92, color: "#2e2119", letterSpacing: 18, zIndex: 1 }}>NUZHA QATAR</div>
        <div style={{ display: "flex", fontSize: 40, color: "#faf6ee", marginTop: 12, zIndex: 1 }}>Discover. Compare. Escape.</div>
      </div>
    ),
    size,
  );
}
