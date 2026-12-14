import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "NUZHA QATAR – نُزهة قطر", short_name: "NUZHA", start_url: "/en", display: "standalone", background_color: "#faf6ee", theme_color: "#faf6ee", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
