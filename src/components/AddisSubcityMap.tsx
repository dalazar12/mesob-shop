"use client";

import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import { SUB_CITIES } from "@/lib/format";

interface SubcityCoords {
  lat: number;
  lng: number;
  note: string;
}

const SUBCITY_COORDS: Record<string, SubcityCoords> = {
  Bole: { lat: 8.9956, lng: 38.7892, note: "Bole Medhanialem, Edna Mall, Bole 14/15" },
  Kirkos: { lat: 9.0054, lng: 38.7578, note: "Kazanchis, Meskel Square, Sarbet" },
  Yeka: { lat: 9.0358, lng: 38.8025, note: "CMC, Ayat, Megenagna" },
  "Nefas Silk-Lafto": { lat: 8.9632, lng: 38.7468, note: "Lebu, Jemo, Lafto" },
  Lideta: { lat: 9.0124, lng: 38.7385, note: "Mexico, Sengatera, Lideta" },
  Arada: { lat: 9.0332, lng: 38.7516, note: "Piazza, Churchill Ave, Sidist Kilo" },
  "Addis Ketema": { lat: 9.0295, lng: 38.7278, note: "Merkato, Autobis Tera" },
  Gulele: { lat: 9.0642, lng: 38.7398, note: "Shiromeda, Entoto, Wingate" },
  "Kolfe Keranio": { lat: 9.0168, lng: 38.6952, note: "Kolfe, Betel, Alem Bank" },
  "Akaky Kaliti": { lat: 8.8865, lng: 38.7895, note: "Kality, Gelan, Dukem route" },
  "Lemi Kura": { lat: 9.0085, lng: 38.8642, note: "Summit, Figa, Meri" },
};

const DEFAULT_COORDS: SubcityCoords = {
  lat: 9.0054,
  lng: 38.7636,
  note: "Select a sub-city above to focus on your delivery area",
};

interface Props {
  subCity: string;
}

export default function AddisSubcityMap({ subCity }: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const markerRef = useRef<unknown>(null);

  const matchedKey = Object.keys(SUBCITY_COORDS).find(
    (k) => k.toLowerCase() === subCity.trim().toLowerCase()
  );
  const info = matchedKey ? SUBCITY_COORDS[matchedKey] : DEFAULT_COORDS;
  const label = matchedKey || subCity || "Addis Ababa";
  const zoomLevel = matchedKey ? 13 : 11;

  useEffect(() => {
    let active = true;

    async function renderMap() {
      if (!mapContainerRef.current) return;
      try {
        const L = (await import("leaflet")).default;
        if (!document.getElementById("leaflet-css")) {
          const link = document.createElement("link");
          link.id = "leaflet-css";
          link.rel = "stylesheet";
          link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
          document.head.appendChild(link);
        }
        if (!active || !mapContainerRef.current) return;

        if (!mapInstanceRef.current) {
          const map = L.map(mapContainerRef.current).setView([info.lat, info.lng], zoomLevel);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "© OpenStreetMap contributors",
          }).addTo(map);

          const marker = L.circleMarker([info.lat, info.lng], {
            radius: 10,
            color: "#14532d",
            fillColor: "#eab308",
            fillOpacity: 0.9,
            weight: 3,
          })
            .addTo(map)
            .bindPopup(`<strong>${label}</strong><br/>${info.note}`);

          mapInstanceRef.current = map;
          markerRef.current = marker;
        } else {
          const map = mapInstanceRef.current as {
            setView: (coords: [number, number], zoom: number) => void;
          };
          const marker = markerRef.current as {
            setLatLng: (coords: [number, number]) => {
              bindPopup: (html: string) => { openPopup: () => void };
            };
          };
          map.setView([info.lat, info.lng], zoomLevel);
          marker
            .setLatLng([info.lat, info.lng])
            .bindPopup(`<strong>${label}</strong><br/>${info.note}`)
            .openPopup();
        }
      } catch {
        // Leaflet not installed yet; summary remains visible
      }
    }

    renderMap();
    return () => {
      active = false;
    };
  }, [info.lat, info.lng, info.note, label, zoomLevel]);

  return (
    <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-stone-900">Delivery Area Map</p>
          <p className="text-xs text-stone-500">
            {matchedKey
              ? `${matchedKey} Sub-city · ${SUB_CITIES.length} sub-cities supported`
              : "Pick a sub-city to pin your delivery zone"}
          </p>
        </div>
        {matchedKey && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
            {matchedKey}
          </span>
        )}
      </div>

      <div
        ref={mapContainerRef}
        className="h-56 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
      />

      <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-stone-700 ring-1 ring-amber-900/10">
        <span className="inline-flex items-center gap-1.5 font-medium text-stone-900">
          <MapPin className="h-4 w-4 shrink-0 text-brand" />
          <span>
            <strong>{label}:</strong> {info.note}
          </span>
        </span>
        <span className="shrink-0 font-mono text-[11px] text-stone-500">
          {info.lat.toFixed(4)}, {info.lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}