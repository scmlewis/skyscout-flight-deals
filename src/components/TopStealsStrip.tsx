"use client";

import { formatPrice, getAirlineLabel } from "@/data/airlines";
import { CountryFlag } from "@/components/CountryFlag";
import { getDestinationPhoto } from "@/data/destinationsMedia";
import type { EvaluatedDeal } from "@/lib/filterEngine";
import { formatDuration, formatShortDate } from "@/lib/i18n";
import type { CurrencyCode, FareDateChip, Locale } from "@/types/flight";
import { ArrowUpRight, Plane } from "lucide-react";

interface TopStealsStripProps {
  items: EvaluatedDeal[];
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  onSelect: (item: EvaluatedDeal, initialChip?: FareDateChip) => void;
}

export function TopStealsStrip({
  items,
  locale,
  currency,
  includeBag20kg,
  onSelect,
}: TopStealsStripProps) {
  const isZh = locale === "zh-HK";

  const top3 = [...items]
    .sort((a, b) => b.discountPct - a.discountPct || a.bestPriceHkd - b.bestPriceHkd)
    .slice(0, 3);

  if (top3.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          {isZh ? "今日焦點低價" : "Featured Price Drops"}
        </h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {isZh ? "與過去 90 日中位價相比" : "Compared to 90-day median fare"}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3.map((item) => {
          const { deal, bestChip, bestPriceHkd, discountPct } = item;
          const airlineLabel = getAirlineLabel(
            bestChip.airlineCode,
            locale,
            bestChip.airlineName
          );
          const photoUrl = getDestinationPhoto(
            deal.destination,
            deal.region,
            deal.imageUrl
          );

          return (
            <button
              key={deal.id}
              type="button"
              onClick={() => onSelect(item)}
              className="group relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-left hover:border-zinc-300 dark:hover:border-zinc-700 transition-all cursor-pointer active:scale-[0.99] flex flex-col"
            >
              {/* Destination Photo Banner with Contrast Scrim */}
              <div className="relative h-28 w-full overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                <img
                  src={photoUrl}
                  alt={isZh ? deal.cityZh : deal.cityEn}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/30 to-transparent" />

                {/* Top Badges */}
                <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950/75 backdrop-blur-xs text-white font-mono text-[11px] font-semibold">
                    {deal.origin}
                    <Plane className="h-2.5 w-2.5 mx-0.5 text-blue-400" />
                    {deal.destination}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-orange-600 text-white text-[11px] font-bold tabular-nums">
                    -{discountPct}%
                  </span>
                </div>

                {/* Bottom City Overlay with Circular National Flag */}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CountryFlag countryEn={deal.countryEn} size={17} className="ring-white/30" />
                      <h3 className="text-base font-semibold tracking-tight text-white truncate">
                        {isZh ? deal.cityZh : deal.cityEn}
                      </h3>
                    </div>
                    <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                      {isZh ? deal.countryZh : deal.countryEn} ·{" "}
                      {bestChip.stops === 0 ? (isZh ? "直航" : "Direct") : isZh ? "1 程轉機" : "1 stop"} ·{" "}
                      {formatDuration(bestChip.flightMinutes, locale)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold tabular-nums tracking-tight text-white">
                      {formatPrice(bestPriceHkd, currency)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Boarding-Pass Stub Footer */}
              <div className="relative px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs border-t border-dashed border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono text-[10px] font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
                    {bestChip.airlineCode}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-400 truncate">
                    {formatShortDate(bestChip.departDate, locale)} · {bestChip.days}
                    {isZh ? "日" : "d"}
                    {includeBag20kg ? " · 20kg" : ""}
                    {` · ${airlineLabel}`}
                  </span>
                </div>
                <span className="inline-flex items-center gap-0.5 font-medium text-blue-600 dark:text-blue-400 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  {isZh ? "詳情" : "View"}
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
