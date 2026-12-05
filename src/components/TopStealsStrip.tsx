"use client";

import { AIRLINES, formatPrice } from "@/data/airlines";
import type { EvaluatedDeal } from "@/lib/filterEngine";
import { formatChipDate, formatDuration } from "@/lib/i18n";
import type { CurrencyCode, Locale } from "@/types/flight";
import { ArrowUpRight } from "lucide-react";

interface TopStealsStripProps {
  items: EvaluatedDeal[];
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  onSelect: (item: EvaluatedDeal) => void;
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
        {top3.map((item, idx) => {
          const { deal, bestChip, bestPriceHkd, discountPct } = item;
          const airline = AIRLINES[bestChip.airlineCode];
          const isPrimary = idx === 0;

          return (
            <button
              key={deal.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`group rounded-xl border p-4 text-left transition-all cursor-pointer active:scale-[0.99] ${
                isPrimary
                  ? "border-blue-600/40 dark:border-blue-500/40 bg-blue-600/[0.04] dark:bg-blue-500/[0.06] hover:border-blue-600/70"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-medium text-zinc-500 dark:text-zinc-400">
                      {deal.origin} → {deal.destination}
                    </span>
                    <span className="text-orange-600 dark:text-orange-400 font-semibold tabular-nums">
                      -{discountPct}%
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                    {isZh ? deal.cityZh : deal.cityEn}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {bestChip.stops === 0 ? (isZh ? "直航" : "Direct") : isZh ? "1 程轉機" : "1 stop"}
                    {" · "}
                    {formatDuration(bestChip.flightMinutes, locale)}
                    {" · "}
                    {isZh ? airline?.nameZh : airline?.nameEn}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xl font-bold tabular-nums tracking-tight text-zinc-950 dark:text-white">
                    {formatPrice(bestPriceHkd, currency)}
                  </div>
                  <div className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                    {includeBag20kg ? (isZh ? "連 20kg 來回" : "w/ 20kg RT") : isZh ? "來回連稅" : "RT all-in"}
                  </div>
                </div>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/80 flex items-center justify-between text-xs">
                <span className="text-zinc-600 dark:text-zinc-400">
                  {formatChipDate(bestChip.departDate, locale)} · {bestChip.days}
                  {isZh ? "日" : "d"}
                </span>
                <span className="inline-flex items-center gap-0.5 font-medium text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                  {isZh ? "查看詳情" : "Details"}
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
