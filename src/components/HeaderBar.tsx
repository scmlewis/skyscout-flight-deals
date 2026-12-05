"use client";

import { CURRENCIES, ORIGINS } from "@/data/airlines";
import type { CurrencyCode, Locale, OriginCode } from "@/types/flight";
import {
  CalendarDays,
  Globe,
  HelpCircle,
  LayoutGrid,
  Map as MapIcon,
  Moon,
  Plane,
  Search,
  Share2,
  Sun,
  X,
} from "lucide-react";

export type ViewMode = "grid" | "map" | "leave";

interface HeaderBarProps {
  origin: OriginCode;
  onOriginChange: (origin: OriginCode) => void;
  query: string;
  onQueryChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (v: ViewMode) => void;
  locale: Locale;
  onLocaleToggle: () => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  theme: "dark" | "light";
  onThemeToggle: () => void;
  onShare: () => void;
  onOpenAbout: () => void;
}

export function HeaderBar({
  origin,
  onOriginChange,
  query,
  onQueryChange,
  viewMode,
  onViewModeChange,
  locale,
  onLocaleToggle,
  currency,
  onCurrencyChange,
  theme,
  onThemeToggle,
  onShare,
  onOpenAbout,
}: HeaderBarProps) {
  const isZh = locale === "zh-HK";

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1400px] px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Crisp Typographic Brand + Origin Select */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink">
          <div className="flex items-center gap-2 shrink-0">
            <span className="h-7 w-7 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center">
              <Plane className="h-3.5 w-3.5 -rotate-45" strokeWidth={2} />
            </span>
            <span className="font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-[15px] hidden sm:inline">
              SkyScout
            </span>
          </div>

          <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />

          <select
            aria-label={isZh ? "出發機場" : "Departure airport"}
            value={origin}
            onChange={(e) => onOriginChange(e.target.value as OriginCode)}
            className="h-8 sm:h-9 max-w-[96px] sm:max-w-none rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 sm:px-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer truncate"
          >
            {ORIGINS.map((o) => (
              <option key={o.code} value={o.code}>
                {o.code} · {isZh ? o.cityZh : o.cityEn}
              </option>
            ))}
          </select>
        </div>

        {/* Center: Search */}
        <div className="relative flex-1 max-w-md hidden md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={
              isZh
                ? "搜尋城市或機場代碼（大阪、Tokyo、LHR）"
                : "Search city or IATA (Osaka, Tokyo, LHR)"
            }
            className="w-full h-9 pl-9 pr-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right: View Switcher + Utilities */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 h-8 sm:h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900">
            {(
              [
                { id: "grid", icon: LayoutGrid, zh: "總覽", en: "Fares" },
                { id: "map", icon: MapIcon, zh: "地圖", en: "Map" },
                { id: "leave", icon: CalendarDays, zh: "假期", en: "Holidays" },
              ] as const
            ).map(({ id, icon: Icon, zh, en }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onViewModeChange(id)}
                  aria-label={isZh ? zh : en}
                  className={`h-7 sm:h-7.5 px-2 sm:px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">{isZh ? zh : en}</span>
                </button>
              );
            })}
          </div>

          <select
            aria-label={isZh ? "貨幣" : "Currency"}
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="hidden sm:block h-9 min-w-[68px] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onLocaleToggle}
            className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1 transition cursor-pointer active:scale-[0.98]"
            title={isZh ? "Switch to English" : "切換至繁體中文"}
          >
            <Globe className="hidden sm:inline h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>{isZh ? "EN" : "繁"}</span>
          </button>

          <button
            type="button"
            onClick={onThemeToggle}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center transition cursor-pointer active:scale-[0.98]"
            aria-label={isZh ? "切換主題" : "Toggle theme"}
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAbout}
            className="hidden sm:inline-flex h-9 w-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 items-center justify-center transition cursor-pointer active:scale-[0.98]"
            aria-label={isZh ? "關於及使用攻略" : "About & Guide"}
            title={isZh ? "關於及使用攻略" : "About & Guide"}
          >
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onShare}
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-[0.98] whitespace-nowrap"
            aria-label={isZh ? "複製連結" : "Copy link"}
            title={isZh ? "複製搜尋連結" : "Copy search link"}
          >
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden lg:inline">{isZh ? "分享搜尋" : "Share"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
