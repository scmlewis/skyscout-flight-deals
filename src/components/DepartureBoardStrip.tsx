"use client";

import { formatPrice } from "@/data/airlines";
import { AIRPORT_FULL_NAMES } from "@/data/destinationsMedia";
import { PUBLIC_HOLIDAY_PRESETS } from "@/lib/holidays";
import type { CurrencyCode, Locale, OriginCode } from "@/types/flight";
import { CalendarClock, PlaneTakeoff } from "lucide-react";

interface DepartureBoardStripProps {
  origin: OriginCode;
  routeCount: number;
  lowestPriceHkd: number | null;
  updatedDate?: string | null;
  currency: CurrencyCode;
  locale: Locale;
  onJumpToHolidays: () => void;
}

export function DepartureBoardStrip({
  origin,
  routeCount,
  lowestPriceHkd,
  updatedDate,
  currency,
  locale,
  onJumpToHolidays,
}: DepartureBoardStripProps) {
  const isZh = locale === "zh-HK";
  const airport = AIRPORT_FULL_NAMES[origin];
  const todayIso = new Date().toISOString().slice(0, 10);
  const nextHoliday =
    PUBLIC_HOLIDAY_PRESETS.find((h) => h.endDate >= todayIso) ??
    PUBLIC_HOLIDAY_PRESETS[PUBLIC_HOLIDAY_PRESETS.length - 1];

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#111113] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Left: Airport Departure Identity */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0">
          <PlaneTakeoff className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-bold tracking-tight text-zinc-950 dark:text-white">
              {origin}
            </span>
            <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate">
              {isZh ? airport.zh : airport.en}
            </span>
            <span className="hidden md:inline text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
              · {isZh ? airport.terminalHintZh : airport.terminalHintEn}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
            {isZh
              ? `追蹤 ${routeCount} 條航線 · 未來 7 個月`
              : `Tracking ${routeCount} routes · Next 7 months`}
            {lowestPriceHkd !== null && (
              <>
                {" · "}
                {isZh ? "最低來回 " : "From "}
                <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">
                  {formatPrice(lowestPriceHkd, currency)}
                </strong>
              </>
            )}
            {updatedDate && (
              <>
                {" · "}
                {isZh ? `更新 ${updatedDate}` : `Updated ${updatedDate}`}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Right: Next Public Holiday Countdown Pill */}
      <button
        type="button"
        onClick={onJumpToHolidays}
        className="inline-flex items-center justify-between sm:justify-start gap-2.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 hover:border-blue-600/50 text-left transition cursor-pointer shrink-0 group"
      >
        <CalendarClock className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" strokeWidth={1.75} />
        <div className="text-xs leading-tight">
          <div className="font-medium text-zinc-800 dark:text-zinc-200">
            {isZh
              ? `下個長假：${nextHoliday.labelZh}`
              : `Next Break: ${nextHoliday.labelEn}`}
          </div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {isZh ? `${nextHoliday.tipZh} · 查看假期航線 →` : `${nextHoliday.tipEn} · View holiday fares →`}
          </div>
        </div>
      </button>
    </div>
  );
}
