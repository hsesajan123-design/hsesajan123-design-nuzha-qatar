"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  kind: "hotel" | "venue" | "destination" | "area";
  label: string;
  href?: string;
  sub?: string;
  highlight?: boolean;
}

const COLORS: Record<MapPoint["kind"], string> = { hotel: "#b8653f", venue: "#4a3426", destination: "#b08d4a", area: "#7a6a5d" };

/**
 * Leaflet map. Tiles default to OpenStreetMap (fine for low traffic; see docs/DEPLOYMENT.md to switch to a
 * provider with a free tier and usage dashboard such as MapTiler or Stadia via NEXT_PUBLIC_MAP_TILE_URL).
 */
export function MapView({ points, center = [25.32, 51.45], zoom = 10, className = "h-[520px]", legend, layersLabel, attribution, fit = false }: {
  points: MapPoint[]; center?: [number, number]; zoom?: number; className?: string; legend?: Partial<Record<MapPoint["kind"], string>>; layersLabel?: string; attribution: string; fit?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState<Record<MapPoint["kind"], boolean>>({ hotel: true, venue: true, destination: true, area: false });
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current || mapRef.current) return;
      const map = L.map(el.current, { scrollWheelZoom: false }).setView(center, zoom);
      L.tileLayer(process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      draw(L, layerRef.current, points, visible);
      if (fit && points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [24, 24], maxZoom: 14 });
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      if (!mapRef.current) return;
      draw(await import("leaflet"), layerRef.current, points, visible);
    })();
     
  }, [visible, points]);

  return (
    <div>
      {legend && (
        <fieldset className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          {layersLabel && <legend className="sr-only">{layersLabel}</legend>}
          {(Object.keys(legend) as MapPoint["kind"][]).map((k) => (
            <label key={k} className="chip cursor-pointer gap-2">
              <input type="checkbox" checked={visible[k]} onChange={(e) => setVisible((v) => ({ ...v, [k]: e.target.checked }))} className="accent-terracotta-500" />
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[k] }} />
              {legend[k]}
            </label>
          ))}
        </fieldset>
      )}
      <div ref={el} className={`w-full overflow-hidden rounded-2xl border border-line ${className}`} role="region" aria-label="Map" />
    </div>
  );
}

function draw(L: typeof import("leaflet"), layer: import("leaflet").LayerGroup | null, points: MapPoint[], visible: Record<MapPoint["kind"], boolean>) {
  if (!layer) return;
  layer.clearLayers();
  for (const p of points) {
    if (!visible[p.kind] && !p.highlight) continue;
    const m = L.circleMarker([p.lat, p.lng], {
      radius: p.highlight ? 10 : p.kind === "area" ? 6 : 7,
      color: p.highlight ? "#2e2119" : "#fffdf8",
      weight: p.highlight ? 3 : 2,
      fillColor: COLORS[p.kind],
      fillOpacity: 0.95,
    });
    const div = document.createElement("div");
    const a = document.createElement(p.href ? "a" : "span");
    a.textContent = p.label;
    a.setAttribute("style", "font-weight:600;color:#4a3426");
    if (p.href) (a as HTMLAnchorElement).href = p.href;
    div.appendChild(a);
    if (p.sub) {
      const s = document.createElement("div");
      s.textContent = p.sub;
      s.setAttribute("style", "font-size:12px;color:#7a6a5d");
      div.appendChild(s);
    }
    m.bindPopup(div);
    m.bindTooltip(p.label);
    layer.addLayer(m);
  }
}
