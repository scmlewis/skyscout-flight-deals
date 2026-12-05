"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type * as LeafletNS from "leaflet";
import { formatPrice, getAirlineLabel } from "@/data/airlines";
import { chipEffectivePrice, type EvaluatedDeal } from "@/lib/filterEngine";
import { formatDuration, formatShortDate, REGION_LABELS } from "@/lib/i18n";
import type { DataSourceMode } from "@/lib/providers/flightProvider";
import type {
  CurrencyCode,
  FareDateChip,
  Locale,
  OriginCode,
  RegionKey,
} from "@/types/flight";
import { Flame, Globe2, Plane, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

interface PriceMapViewProps {
  origin: OriginCode;
  items: EvaluatedDeal[];
  selectedRegions: RegionKey[];
  dataSource: DataSourceMode;
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  theme: "dark" | "light";
  onSelect: (item: EvaluatedDeal, initialChip?: FareDateChip) => void;
}

// [lat, lng] for Leaflet
const ORIGIN_LATLNG: Record<OriginCode, [number, number]> = {
  HKG: [22.31, 113.91],
  MFM: [22.15, 113.59],
  SZX: [22.64, 113.81],
  CAN: [23.39, 113.30],
  TPE: [25.08, 121.23],
  SIN: [1.36, 103.99],
};

type MapFocus = "apac" | "japan" | "sea" | "europe" | "oceania" | "americas" | "world";

const FOCUS_PRESETS: Record<
  MapFocus,
  { center: [number, number]; zoom: number; zh: string; en: string }
> = {
  apac: { center: [21, 118], zoom: 4, zh: "亞太區", en: "Asia-Pacific" },
  japan: { center: [34, 132], zoom: 5, zh: "日本及台韓", en: "Japan & NE Asia" },
  sea: { center: [10, 108], zoom: 5, zh: "東南亞", en: "SE Asia" },
  europe: { center: [49, 10], zoom: 4, zh: "歐洲", en: "Europe" },
  oceania: { center: [-28, 148], zoom: 4, zh: "澳紐", en: "Oceania" },
  americas: { center: [38, -100], zoom: 3, zh: "美加", en: "Americas" },
  world: { center: [22, 80], zoom: 2, zh: "全球視角", en: "Global" },
};

function regionToMapFocus(regions: RegionKey[]): MapFocus {
  if (regions.length === 0) return "apac";
  if (regions.length > 1) return "world";
  switch (regions[0]) {
    case "japan":
    case "northeast_asia":
      return "japan";
    case "southeast_asia":
      return "sea";
    case "europe":
      return "europe";
    case "americas_oceania":
      return "world";
    case "south_asia_me":
      return "world";
    default:
      return "apac";
  }
}

/**
 * Computes a smooth curved polyline in [lat, lng] between origin and destination.
 */
function createCurvedArcLatLng(
  start: [number, number],
  end: [number, number],
  steps = 32
): [number, number][] {
  const [lat1, lng1] = start;
  let [lat2, lng2] = end;

  if (lng2 - lng1 > 180) lng2 -= 360;
  if (lng1 - lng2 > 180) lng2 += 360;

  const midLng = (lng1 + lng2) / 2;
  const dist = Math.hypot(lng2 - lng1, lat2 - lat1);
  const arcLift = Math.min(18, dist * 0.16);
  const midLat = (lat1 + lat2) / 2 + arcLift;

  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = Math.max(
      -82,
      Math.min(82, inv * inv * lat1 + 2 * inv * t * midLat + t * t * lat2)
    );
    const lng = inv * inv * lng1 + 2 * inv * t * midLng + t * t * lng2;
    pts.push([lat, lng]);
  }
  return pts;
}

export function PriceMapView({
  origin,
  items,
  selectedRegions,
  dataSource,
  locale,
  currency,
  includeBag20kg,
  theme,
  onSelect,
}: PriceMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const tileGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const overlayGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const arcLayersRef = useRef<Map<string, LeafletNS.Polyline>>(new Map());

  const [mapReady, setMapReady] = useState(false);
  const [focus, setFocus] = useState<MapFocus>("apac");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const isZh = locale === "zh-HK";

  const hoveredItem = useMemo(
    () => items.find((i) => i.deal.id === hoveredId) ?? null,
    [items, hoveredId]
  );

  // 1. Initialize Leaflet map once on mount (client-only dynamic import)
  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: FOCUS_PRESETS.apac.center,
        zoom: FOCUS_PRESETS.apac.zoom,
        minZoom: 2,
        maxZoom: 9,
        zoomControl: false,
        worldCopyJump: true,
      });

      tileGroupRef.current = L.layerGroup().addTo(map);
      overlayGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileGroupRef.current = null;
      overlayGroupRef.current = null;
      arcLayersRef.current.clear();
      setMapReady(false);
    };
  }, []);

  // 2. Swap Esri Dark Gray / Light Gray basemap seamlessly on theme toggle (zero crash!)
  useEffect(() => {
    const L = leafletRef.current;
    const tileGroup = tileGroupRef.current;
    if (!L || !tileGroup || !mapReady) return;

    tileGroup.clearLayers();

    const baseUrl =
      theme === "dark"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

    const refUrl =
      theme === "dark"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
        : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

    L.tileLayer(baseUrl, {
      attribution: "Tiles &copy; Esri",
      maxZoom: 16,
    }).addTo(tileGroup);

    L.tileLayer(refUrl, {
      maxZoom: 16,
      opacity: 0.85,
    }).addTo(tileGroup);
  }, [theme, mapReady]);

  // 3. Render curved flight arcs + pulsing origin beacon + destination price pills
  useEffect(() => {
    const L = leafletRef.current;
    const overlay = overlayGroupRef.current;
    if (!L || !overlay || !mapReady) return;

    overlay.clearLayers();
    arcLayersRef.current.clear();

    const originLatLng = ORIGIN_LATLNG[origin];

    // A. Curved Flight Arcs
    for (const item of items) {
      const destLatLng: [number, number] = [
        item.deal.coords[1],
        item.deal.coords[0],
      ];
      const arcCoords = createCurvedArcLatLng(originLatLng, destLatLng);
      const poly = L.polyline(arcCoords, {
        color: item.isSteal ? "#ea580c" : "#2563eb",
        weight: item.isSteal ? 1.8 : 1.15,
        opacity: item.isSteal ? 0.55 : theme === "dark" ? 0.32 : 0.3,
        dashArray: item.bestChip.stops === 1 ? "4 4" : undefined,
        interactive: false,
      }).addTo(overlay);

      arcLayersRef.current.set(item.deal.id, poly);
    }

    // B. Crisp Origin Hub Marker (no infinite ping animation)
    const originIcon = L.divIcon({
      className: "skyscout-map-marker",
      html: `
        <div class="relative flex items-center justify-center">
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-mono text-[11px] font-bold shadow-md ring-2 ring-white dark:ring-zinc-950">
            ${origin}
          </span>
        </div>
      `,
      iconSize: [46, 24],
      iconAnchor: [23, 12],
    });

    L.marker(originLatLng, {
      icon: originIcon,
      interactive: false,
      zIndexOffset: 500,
    }).addTo(overlay);

    // C. Destination Price Pill Markers (steals sit above regular)
    const sorted = [...items].sort(
      (a, b) => Number(a.isSteal) - Number(b.isSteal)
    );

    for (const item of sorted) {
      const destLatLng: [number, number] = [
        item.deal.coords[1],
        item.deal.coords[0],
      ];
      const priceLabel = formatPrice(item.bestPriceHkd, currency);
      const cityShort = isZh
        ? item.deal.cityZh.split(" ")[0]
        : item.deal.destination;

      const colorCls = item.isSteal
        ? "bg-orange-600 text-white border-orange-300/70 dark:border-orange-400/50"
        : item.bestChip.tier === "great"
          ? "bg-blue-600 text-white border-blue-300/70 dark:border-blue-400/50"
          : "bg-zinc-900/95 dark:bg-zinc-800/95 text-white border-zinc-600/60";

      const icon = L.divIcon({
        className: "skyscout-map-marker",
        html: `
          <button type="button" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shadow-md border whitespace-nowrap transition-transform duration-150 hover:scale-110 cursor-pointer ${colorCls}">
            <span class="opacity-85 font-semibold">${cityShort}</span>
            <span>${priceLabel}</span>
          </button>
        `,
        iconSize: [0, 0],
        iconAnchor: [40, 13],
      });

      const marker = L.marker(destLatLng, {
        icon,
        zIndexOffset: item.isSteal ? 200 : 100,
      }).addTo(overlay);

      marker.on("mouseover", () => {
        setHoveredId(item.deal.id);
        marker.setZIndexOffset(1000);
        const arc = arcLayersRef.current.get(item.deal.id);
        arc?.setStyle({ color: "#2563eb", weight: 3, opacity: 0.95 });
      });

      marker.on("mouseout", () => {
        setHoveredId((curr) => (curr === item.deal.id ? null : curr));
        marker.setZIndexOffset(item.isSteal ? 200 : 100);
        const arc = arcLayersRef.current.get(item.deal.id);
        arc?.setStyle({
          color: item.isSteal ? "#ea580c" : "#2563eb",
          weight: item.isSteal ? 1.8 : 1.15,
          opacity: item.isSteal ? 0.55 : theme === "dark" ? 0.32 : 0.3,
        });
      });

      marker.on("click", () => {
        setHoveredId(null);
        onSelect(item);
      });
    }
  }, [items, origin, currency, isZh, theme, mapReady, onSelect]);

  const flyToFocus = (key: MapFocus) => {
    setFocus(key);
    const preset = FOCUS_PRESETS[key];
    mapRef.current?.flyTo(preset.center, preset.zoom, { duration: 0.75 });
  };

  // 4. Sync map viewport automatically when FilterBar regions change
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const nextFocus = regionToMapFocus(selectedRegions);
    setFocus(nextFocus);
    const preset = FOCUS_PRESETS[nextFocus];
    mapRef.current.flyTo(preset.center, preset.zoom, { duration: 0.75 });
  }, [selectedRegions, mapReady]);

  return (
    <div className="space-y-3">
      {/* Map Controls Row */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 mr-1">
            <Globe2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            {isZh ? "切換區域：" : "Region:"}
          </span>
          {(Object.keys(FOCUS_PRESETS) as MapFocus[]).map((key) => {
            const active = focus === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => flyToFocus(key)}
                className={`px-2.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white"
                    : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                {isZh ? FOCUS_PRESETS[key].zh : FOCUS_PRESETS[key].en}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 text-[11px] mr-1">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                dataSource === "demo"
                  ? "bg-orange-500"
                  : "bg-blue-600 dark:bg-blue-400"
              }`}
            />
            {dataSource === "demo"
              ? isZh
                ? "示範票價"
                : "Demo Fares"
              : isZh
                ? "即時票價"
                : "Live Fares"}
          </span>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a2e] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-sky-500/50 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a2e] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-sky-500/50 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => flyToFocus("apac")}
            className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a2e] inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-sky-500/50 cursor-pointer"
            aria-label="Reset map"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">{isZh ? "重設" : "Reset"}</span>
          </button>
        </div>
      </div>

      {/* Real Interactive Leaflet Map Canvas (isolated stacking context so Leaflet panes never bleed over drawers) */}
      <div className="relative isolate z-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#d5dce2] dark:bg-[#1b222c] overflow-hidden shadow-sm">
        <div
          ref={containerRef}
          className="w-full h-[62dvh] min-h-[400px] sm:h-[600px] z-0"
        />

        {/* Legend Pill */}
        <div className="absolute bottom-3 left-3 z-[400] flex items-center gap-2.5 sm:gap-3 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/95 dark:bg-zinc-950/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 text-[11px] shadow-sm pointer-events-none">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            {isZh ? "罕見低價" : "Rare Low"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            {isZh ? "低於中位" : "Good Value"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-800" />
            {isZh ? "正常" : "Standard"}
          </span>
          <span className="hidden sm:inline text-zinc-400">
            · {isZh ? "可拖曳及縮放" : "Drag & scroll to zoom"}
          </span>
        </div>

        {/* Floating Hover Preview Card (desktop pointer hover only; hidden on mobile touch) */}
        {hoveredItem && (
          <div className="hidden sm:block absolute top-3 right-3 z-[400] w-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md p-4 shadow-xl pointer-events-none">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {isZh ? hoveredItem.deal.cityZh : hoveredItem.deal.cityEn}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {hoveredItem.deal.destination}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {isZh
                    ? REGION_LABELS[hoveredItem.deal.region].zh
                    : REGION_LABELS[hoveredItem.deal.region].en}
                  {" · "}
                  {hoveredItem.bestChip.stops === 0
                    ? isZh
                      ? "直航"
                      : "Direct"
                    : isZh
                      ? "1 程轉機"
                      : "1 stop"}
                  {" · "}
                  {formatDuration(hoveredItem.bestChip.flightMinutes, locale)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-base font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatPrice(
                    chipEffectivePrice(hoveredItem.bestChip, includeBag20kg),
                    currency
                  )}
                </div>
                {hoveredItem.discountPct > 0 && (
                  <span
                    className={`text-[10px] font-semibold ${
                      hoveredItem.isSteal
                        ? "text-orange-600 dark:text-orange-400"
                        : "text-blue-600 dark:text-blue-400"
                    }`}
                  >
                    -{hoveredItem.discountPct}%
                  </span>
                )}
              </div>
            </div>

            <div className="mt-2.5 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Plane className="h-3 w-3" />
                {getAirlineLabel(
                  hoveredItem.bestChip.airlineCode,
                  locale,
                  hoveredItem.bestChip.airlineName
                )}
              </span>
              <span className="font-medium text-zinc-700 dark:text-zinc-200">
                {formatShortDate(hoveredItem.bestChip.departDate, locale)} ·{" "}
                {hoveredItem.bestChip.days}
                {isZh ? "日" : "d"}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px]">
              {hoveredItem.isSteal ? (
                <span className="inline-flex items-center gap-0.5 text-orange-600 dark:text-orange-400 font-semibold">
                  <Flame className="h-3 w-3" />
                  {isZh ? "接近近季低位" : "Near seasonal low"}
                </span>
              ) : (
                <span className="text-zinc-400">
                  {isZh
                    ? `${hoveredItem.matchingChips.length} 個精選日期`
                    : `${hoveredItem.matchingChips.length} dates`}
                </span>
              )}
              <span className="text-blue-600 dark:text-blue-400 font-medium">
                {isZh ? "點擊查看詳情 →" : "Click for details →"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
