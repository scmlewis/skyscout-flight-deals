"use client";

import { useEffect } from "react";
import type { Locale } from "@/types/flight";
import {
  ArrowRightLeft,
  Briefcase,
  CalendarDays,
  Plane,
  Sparkles,
  X,
} from "lucide-react";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  updatedDate?: string | null;
}

export function AboutModal({
  open,
  onClose,
  locale,
  updatedDate,
}: AboutModalProps) {
  const isZh = locale === "zh-HK";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const features = [
    {
      icon: ArrowRightLeft,
      titleZh: "香港 × 深圳 雙機場即時對比",
      titleEn: "HKG × SZX Cross-Border Comparison",
      descZh:
        "支援一鍵切換香港 (HKG) 及深圳 (SZX) 出發，並喺航線詳情抽屜直接對比另一個機場嘅最低票價同慳幾多。",
      descEn:
        "Switch between Hong Kong (HKG) and Shenzhen (SZX) in one click, and compare the alternate hub's lowest fare directly inside every route drawer.",
    },
    {
      icon: Briefcase,
      titleZh: "連 20kg 寄艙行李真實價",
      titleEn: "True-Cost +20kg Baggage Toggle",
      descZh:
        "開啟「連 20kg 行李」後，會自動為廉航（如香港快運、樂桃、亞航）計入來回寄艙估算費，與傳統航空作公平格價。",
      descEn:
        "Toggle +20kg Bag to dynamically add estimated roundtrip checked-bag fees to low-cost carriers for an apples-to-apples comparison against full-service airlines.",
    },
    {
      icon: Sparkles,
      titleZh: "Google 實價 vs OTA 參考價標籤",
      titleEn: "Google Flights vs. OTA Date Badges",
      descZh:
        "日期標籤清楚區分「Google」直接實價同「OTA」旅遊平台日曆價（如 Trip.com / Skyscanner），點擊即可跳轉核實預訂。",
      descEn:
        "Date chips clearly distinguish direct Google Flights fares from partner OTA calendar fares (Trip.com / Skyscanner), with one-click deep links to verify and book.",
    },
    {
      icon: CalendarDays,
      titleZh: "每日 10:00 HKT 自動更新 · 假期及追蹤清單",
      titleEn: "Daily 10:00 HKT Refresh · Holidays & Watchlist",
      descZh:
        "每日自動抓取全球航線票價並累積 90 日走勢數據；配合「假期」請假攻略、互動地圖及「★ 已追蹤」清單，輕鬆捉緊低位。",
      descEn:
        "Automated daily snapshots track global routes and accumulate real 90-day fare trends, paired with the public holiday leave optimizer, interactive price map, and ★ Watchlist.",
    },
  ];

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-zinc-950/65 backdrop-blur-xs"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={isZh ? "關於 SkyScout" : "About SkyScout"}
        className="relative z-10 w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090b] shadow-2xl p-5 sm:p-6 space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Plane className="h-4.5 w-4.5 -rotate-45" strokeWidth={2} />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                {isZh ? "關於 SkyScout 航線票價追蹤" : "About SkyScout Fare Tracker"}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isZh
                  ? "專為港深旅客而設嘅實戰機票格價工具"
                  : "Built for Hong Kong & Shenzhen travelers to spot real fare drops"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 cursor-pointer shrink-0"
            aria-label={isZh ? "關閉" : "Close"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Feature Pillars */}
        <div className="space-y-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.titleEn}
                className="flex items-start gap-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/50 p-3.5"
              >
                <span className="h-8 w-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    {isZh ? f.titleZh : f.titleEn}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {isZh ? f.descZh : f.descEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 flex-wrap text-[11px] text-zinc-400 dark:text-zinc-500">
          <span>
            {updatedDate
              ? isZh
                ? `最近數據更新：${updatedDate}`
                : `Last data refresh: ${updatedDate}`
              : isZh
                ? "每日 10:00 HKT 自動更新"
                : "Auto-refreshed daily at 10:00 HKT"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer transition"
          >
            {isZh ? "開始格價" : "Start Exploring"}
          </button>
        </div>
      </div>
    </div>
  );
}
