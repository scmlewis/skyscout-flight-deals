"use client";

import { formatPrice, getAirlineLabel } from "@/data/airlines";
import { CountryFlag } from "@/components/CountryFlag";
import { chipEffectivePrice, type EvaluatedDeal } from "@/lib/filterEngine";
import { formatDuration, formatShortDate } from "@/lib/i18n";
import type { CurrencyCode, FareDateChip, Locale } from "@/types/flight";
import { ArrowRight, Briefcase, Plane, Star } from "lucide-react";

interface DealCardProps {
  item: EvaluatedDeal;
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  isWatched?: boolean;
  onToggleWatch?: (routeId: string) => void;
  onSelect: (item: EvaluatedDeal, initialChip?: FareDateChip) => void;
}

export function DealCard({
  item,
  locale,
  currency,
  includeBag20kg,
  isWatched = false,
  onToggleWatch,
  onSelect,
}: DealCardProps) {
  const isZh = locale === "zh-HK";
  const { deal, matchingChips, bestChip, bestPriceHkd, discountPct, wowDeltaHkd, isSteal } = item;
  const bestAirlineLabel = getAirlineLabel(
    bestChip.airlineCode,
    locale,
    bestChip.airlineName
  );

  const topDates = [...matchingChips]
    .sort(
      (a, b) =>
        chipEffectivePrice(a, includeBag20kg) - chipEffectivePrice(b, includeBag20kg)
    )
    .slice(0, 3)
    .sort((a, b) => a.departDate.localeCompare(b.departDate));

  const bagAdj = includeBag20kg ? 260 : 0;
  const lowRef = deal.historicLowHkd + bagAdj;
  const medianRef = deal.median90dHkd + bagAdj;
  const highRef = Math.max(lowRef + 200, medianRef);
  const posPct = Math.max(
    4,
    Math.min(96, ((bestPriceHkd - lowRef) / (highRef - lowRef)) * 100)
  );

  const gaugeLabel =
    posPct <= 25
      ? isZh
        ? "接近近季低位"
        : "Near seasonal low"
      : posPct <= 60
        ? isZh
          ? "低於 90 日中位"
          : "Below 90d median"
        : isZh
          ? "正常票價區間"
          : "Typical range";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className="group flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111113] p-5 hover:border-zinc-300 dark:hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 transition-colors cursor-pointer"
    >
      <div>
        {/* Row 1: Route Tag + Destination + Price */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
              <span>{deal.origin}</span>
              <span className="inline-flex items-center gap-0.5 text-zinc-300 dark:text-zinc-700">
                <span className="w-2.5 h-px bg-current" />
                <Plane className="h-2.5 w-2.5 text-blue-600 dark:text-blue-400" />
                <span className="w-2.5 h-px bg-current" />
              </span>
              <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                {deal.destination}
              </span>
              {onToggleWatch && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWatch(deal.id);
                  }}
                  aria-label={isWatched ? (isZh ? "取消追蹤" : "Unwatch route") : (isZh ? "追蹤航線" : "Watch route")}
                  className={`ml-1 p-0.5 rounded transition cursor-pointer ${
                    isWatched
                      ? "text-amber-500 hover:text-amber-600"
                      : "text-zinc-300 dark:text-zinc-700 hover:text-amber-500"
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isWatched ? "fill-current" : ""}`} />
                </button>
              )}
            </div>
            <div className="mt-1 flex items-center gap-2 min-w-0">
              <CountryFlag countryEn={deal.countryEn} size={18} />
              <h3 className="text-[16px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                {isZh ? deal.cityZh : deal.cityEn}
              </h3>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
              <span className="px-1 py-0.2 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 shrink-0">
                {bestChip.airlineCode}
              </span>
              <span className="truncate">
                {bestChip.stops === 0
                  ? isZh
                    ? "直航"
                    : "Direct"
                  : isZh
                    ? "1 程轉機"
                    : "1 stop"}
                {" · "}
                {formatDuration(bestChip.flightMinutes, locale)}
                {" · "}
                {bestAirlineLabel}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xl font-bold tabular-nums tracking-tight text-zinc-950 dark:text-white">
              {formatPrice(bestPriceHkd, currency)}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[11px]">
              {discountPct > 0 && (
                <span
                  className={`font-semibold tabular-nums ${
                    isSteal
                      ? "text-orange-600 dark:text-orange-400"
                      : "text-blue-600 dark:text-blue-400"
                  }`}
                >
                  -{discountPct}%
                </span>
              )}
              <span className="text-zinc-400 dark:text-zinc-500">
                {includeBag20kg ? (
                  <span className="inline-flex items-center gap-0.5 text-zinc-600 dark:text-zinc-300">
                    <Briefcase className="h-2.5 w-2.5" />
                    20kg
                  </span>
                ) : bestChip.source === "google" ? (
                  <span className="text-blue-600 dark:text-blue-400 font-medium">
                    Google
                  </span>
                ) : bestChip.source === "ota" ? (
                  <span>OTA</span>
                ) : isZh ? (
                  "來回"
                ) : (
                  "RT"
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Row 2: Restrained Monochrome + Cobalt Price-Position Gauge */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-600 dark:text-zinc-400">{gaugeLabel}</span>
            <span className="text-zinc-400 dark:text-zinc-500 tabular-nums">
              {isZh ? "90日中位 " : "90d med "}
              {formatPrice(medianRef, currency)}
            </span>
          </div>
          <div className="relative h-1 rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              style={{ width: `${posPct}%` }}
              className="h-full rounded-full bg-blue-600/35 dark:bg-blue-500/35"
            />
            <span
              style={{ left: `${posPct}%` }}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-[#111113] ${
                isSteal ? "bg-orange-600 dark:bg-orange-500" : "bg-blue-600 dark:bg-blue-500"
              }`}
            />
          </div>
        </div>

        {/* Row 3: Top 3 Featured Dates */}
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          {topDates.map((chip) => {
            const effPrice = chipEffectivePrice(chip, includeBag20kg);
            return (
              <button
                key={`${chip.departDate}-${chip.returnDate}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(item, chip);
                }}
                className="flex flex-col text-left rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 hover:border-blue-600/50 hover:bg-blue-600/[0.04] px-2.5 py-2 transition cursor-pointer"
              >
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1">
                  {chip.holidayTag && (
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                  )}
                  {formatShortDate(chip.departDate, locale)}
                </span>
                <div className="mt-0.5 flex items-baseline justify-between gap-1 w-full">
                  <span className="text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatPrice(effPrice, currency)}
                  </span>
                  <span className="text-[10px] text-zinc-400 tabular-nums">
                    {chip.days}
                    {isZh ? "日" : "d"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-zinc-400 dark:text-zinc-500 tabular-nums shrink-0">
            {isZh
              ? `${matchingChips.length} 個精選日期`
              : `${matchingChips.length} dates`}
          </span>
          {wowDeltaHkd <= -30 && (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums truncate">
              ▼ {formatPrice(Math.abs(wowDeltaHkd), currency)} {isZh ? "vs 上週" : "vs 7d"}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shrink-0">
          <span>{isZh ? "價格走勢及日期" : "Trend & dates"}</span>
          <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
        </span>
      </div>
    </article>
  );
}
