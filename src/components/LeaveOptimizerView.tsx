"use client";

import { useMemo, useState } from "react";
import { formatPrice, getAirlineLabel } from "@/data/airlines";
import { CountryFlag } from "@/components/CountryFlag";
import { PUBLIC_HOLIDAY_PRESETS } from "@/lib/holidays";
import { chipEffectivePrice, type EvaluatedDeal } from "@/lib/filterEngine";
import { formatFullDate } from "@/lib/i18n";
import type { DataSourceMode } from "@/lib/providers/flightProvider";
import type { CurrencyCode, FareDateChip, Locale } from "@/types/flight";
import { CalendarDays, ChevronRight } from "lucide-react";

interface LeaveOptimizerViewProps {
  items: EvaluatedDeal[];
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  dataSource?: DataSourceMode;
  onSelect: (item: EvaluatedDeal, initialChip?: FareDateChip) => void;
}

export function LeaveOptimizerView({
  items,
  locale,
  currency,
  includeBag20kg,
  dataSource = "demo",
  onSelect,
}: LeaveOptimizerViewProps) {
  const [maxLeaveDays, setMaxLeaveDays] = useState<number>(4);
  const isZh = locale === "zh-HK";

  const holidayPlans = useMemo(() => {
    return PUBLIC_HOLIDAY_PRESETS.filter((h) => h.leaveDaysNeeded <= maxLeaveDays).map(
      (holiday) => {
        const matchingDeals = items
          .map((item) => {
            const holChips = item.matchingChips.filter(
              (c) =>
                c.holidayTag === holiday.id ||
                (c.departDate <= holiday.endDate && c.returnDate >= holiday.startDate)
            );
            if (holChips.length === 0) return null;
            const best = holChips.reduce((min, c) =>
              chipEffectivePrice(c, includeBag20kg) <
              chipEffectivePrice(min, includeBag20kg)
                ? c
                : min
            );
            return {
              item,
              chip: best,
              effPrice: chipEffectivePrice(best, includeBag20kg),
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .sort((a, b) => a.effPrice - b.effPrice)
          .slice(0, 6);

        return { holiday, matchingDeals };
      }
    );
  }, [items, maxLeaveDays, includeBag20kg]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
              {isZh ? "公眾假期出遊規劃" : "Public Holiday Trip Planner"}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 text-[11px]">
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
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {isZh
              ? "按最多請假天數，篩選各個長假期最具性價比嘅航線。"
              : "Filter upcoming public holiday windows by max annual leave days."}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 mr-1">
            {isZh ? "最多請假：" : "Max leave:"}
          </span>
          {[1, 2, 3, 4].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setMaxLeaveDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                maxLeaveDays === d
                  ? "bg-blue-600 text-white"
                  : "border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              {isZh ? `≤ ${d} 日` : `≤ ${d}d`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {holidayPlans.map(({ holiday, matchingDeals }) => (
          <section
            key={holiday.id}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center justify-center">
                  <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-zinc-950 dark:text-white">
                      {isZh ? holiday.labelZh : holiday.labelEn}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-blue-600/10 text-blue-700 dark:text-blue-400 text-[11px] font-medium">
                      {isZh ? holiday.tipZh : holiday.tipEn}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {holiday.startDate} → {holiday.endDate}
                  </p>
                </div>
              </div>

              {/* Visual Leave vs Holiday Block Bar */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1" aria-label="Leave ratio">
                  {Array.from({ length: holiday.totalDaysOff }).map((_, i) => {
                    const isLeave = i < holiday.leaveDaysNeeded;
                    return (
                      <span
                        key={i}
                        title={
                          isLeave
                            ? isZh
                              ? "需請年假"
                              : "Annual leave day"
                            : isZh
                              ? "公眾假期 / 週末"
                              : "Public holiday / Weekend"
                        }
                        className={`h-2.5 w-4 rounded-xs ${
                          isLeave
                            ? "bg-orange-600 dark:bg-orange-500"
                            : "bg-blue-600/80 dark:bg-blue-500/80"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums hidden sm:inline">
                  {isZh
                    ? `${holiday.leaveDaysNeeded} 年假 + ${holiday.totalDaysOff - holiday.leaveDaysNeeded} 公假週末`
                    : `${holiday.leaveDaysNeeded} leave + ${holiday.totalDaysOff - holiday.leaveDaysNeeded} off`}
                </span>
              </div>
            </div>

            {matchingDeals.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 py-2">
                {isZh
                  ? "目前條件下未有符合此假期嘅航班。"
                  : "No flights match this holiday under current filters."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {matchingDeals.map(({ item, chip, effPrice }) => {
                  const airlineLabel = getAirlineLabel(
                    chip.airlineCode,
                    locale,
                    chip.airlineName
                  );
                  return (
                    <button
                      key={`${holiday.id}-${item.deal.id}`}
                      type="button"
                      onClick={() => onSelect(item, chip)}
                      className="flex items-center justify-between gap-2 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 hover:border-blue-600/50 text-left transition cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <CountryFlag countryEn={item.deal.countryEn} size={15} />
                          <span className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                            {isZh ? item.deal.cityZh : item.deal.cityEn}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-400">
                            {item.deal.destination}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {formatFullDate(chip.departDate, locale)} · {chip.days}
                          {isZh ? "日" : "d"}
                        </div>
                        <div className="mt-0.5 text-[10px] text-zinc-400">
                          {airlineLabel} ({chip.carrierType})
                        </div>
                      </div>

                      <div className="text-right shrink-0 flex items-center gap-1">
                        <div>
                          <div className="text-sm font-bold tabular-nums text-zinc-950 dark:text-white">
                            {formatPrice(effPrice, currency)}
                          </div>
                          {item.discountPct > 0 && (
                            <div className="text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                              -{item.discountPct}%
                            </div>
                          )}
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
