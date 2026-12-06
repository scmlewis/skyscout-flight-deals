"use client";

import { useEffect, useRef, useState } from "react";
import { CURRENCIES, formatPrice } from "@/data/airlines";
import { PUBLIC_HOLIDAY_PRESETS } from "@/lib/holidays";
import { REGION_LABELS, SORT_LABELS } from "@/lib/i18n";
import type { DurationBucket, FilterState } from "@/lib/filterEngine";
import type { DataSourceMode } from "@/lib/providers/flightProvider";
import type { CurrencyCode, Locale, RegionKey, SortOption } from "@/types/flight";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  PlaneTakeoff,
  RotateCcw,
  SlidersHorizontal,
  Star,
  TrendingDown,
  X,
} from "lucide-react";

interface FilterBarProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  locale: Locale;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  regionCounts: Record<RegionKey, number>;
  activeFilterCount: number;
  dataSource?: DataSourceMode;
  watchedCount?: number;
  watchlistOnly?: boolean;
  onWatchlistOnlyToggle?: () => void;
  onSavePreset: (name: string) => void;
}

const REGION_ORDER: RegionKey[] = [
  "japan",
  "southeast_asia",
  "northeast_asia",
  "europe",
  "americas_oceania",
  "south_asia_me",
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  locale,
  currency,
  onCurrencyChange,
  regionCounts,
  activeFilterCount,
  dataSource = "demo",
  watchedCount = 0,
  watchlistOnly = false,
  onWatchlistOnlyToggle,
  onSavePreset,
}: FilterBarProps) {
  const [holidayOpen, setHolidayOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [barVisible, setBarVisible] = useState(true);
  const barRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);

  const isZh = locale === "zh-HK";

  // Reveal FilterBar on upward scroll, hide smoothly on downward scroll
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 100 || holidayOpen || moreOpen) {
        setBarVisible(true);
        lastScrollY.current = y;
        return;
      }
      const delta = y - lastScrollY.current;
      if (delta > 12 && y > 140) {
        setBarVisible(false);
        lastScrollY.current = y;
      } else if (delta < -8) {
        setBarVisible(true);
        lastScrollY.current = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [holidayOpen, moreOpen]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setHolidayOpen(false);
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHolidayOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleRegion = (r: RegionKey) => {
    const exists = filters.regions.includes(r);
    onChange({
      regions: exists
        ? filters.regions.filter((x) => x !== r)
        : [...filters.regions, r],
    });
  };

  const applyHoliday = (id: string) => {
    if (filters.holidayId === id) {
      onChange({ holidayId: "", startDate: "", endDate: "" });
      setHolidayOpen(false);
      return;
    }
    const preset = PUBLIC_HOLIDAY_PRESETS.find((h) => h.id === id);
    if (!preset) return;
    onChange({
      holidayId: id,
      startDate: preset.startDate,
      endDate: preset.endDate,
    });
    setHolidayOpen(false);
  };

  const activeHoliday = PUBLIC_HOLIDAY_PRESETS.find(
    (h) => h.id === filters.holidayId
  );

  const moreActiveCount =
    (filters.carrier !== "all" ? 1 : 0) +
    (filters.duration !== "all" ? 1 : 0) +
    (filters.noRedEye ? 1 : 0) +
    (filters.maxBudgetHkd !== null ? 1 : 0) +
    (filters.startDate && !filters.holidayId ? 1 : 0);

  const durations: { id: DurationBucket; zh: string; en: string }[] = [
    { id: "all", zh: "不限", en: "Any" },
    { id: "short", zh: "3-4日", en: "3-4d" },
    { id: "medium", zh: "5-8日", en: "5-8d" },
    { id: "long", zh: "9日+", en: "9d+" },
  ];

  return (
    <div
      ref={barRef}
      className={`sticky top-14 sm:top-16 z-30 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/95 dark:bg-[#09090b]/95 backdrop-blur-md transition-all duration-200 ease-out will-change-transform ${
        barVisible || holidayOpen || moreOpen
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "-translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-3">
        {/* Left: Region Pills (single scrollable row on mobile) */}
        <div className="flex items-center gap-1 overflow-x-auto py-0.5 max-w-full">
          <button
            type="button"
            onClick={() => onChange({ regions: [] })}
            className={`px-3 py-1.5 min-h-[34px] rounded-full text-xs font-medium transition shrink-0 cursor-pointer ${
              filters.regions.length === 0
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
            }`}
          >
            {isZh ? "全部地區" : "All"}
          </button>

          {REGION_ORDER.map((r) => {
            const count = regionCounts[r] ?? 0;
            if (count === 0) return null;
            const active = filters.regions.includes(r);
            return (
              <button
                key={r}
                type="button"
                onClick={() => toggleRegion(r)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-full text-xs font-medium transition shrink-0 cursor-pointer ${
                  active
                    ? "bg-blue-600/12 text-blue-700 dark:text-blue-400 ring-1 ring-inset ring-blue-600/40"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                }`}
              >
                <span>{isZh ? REGION_LABELS[r].zh : REGION_LABELS[r].en}</span>
                <span className="text-[10px] opacity-60 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Single-Row Scrollable Filter Chips on Mobile, Wrapped on Desktop */}
        <div className="flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pb-0.5 md:pb-0">
          <button
            type="button"
            onClick={() => onChange({ includeBag20kg: !filters.includeBag20kg })}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition shrink-0 cursor-pointer active:scale-[0.98] ${
              filters.includeBag20kg
                ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isZh ? "連 20kg 行李" : "+20kg Bag"}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ directOnly: !filters.directOnly })}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition shrink-0 cursor-pointer active:scale-[0.98] ${
              filters.directOnly
                ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <PlaneTakeoff className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isZh ? "直航" : "Direct"}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ stealsOnly: !filters.stealsOnly })}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition shrink-0 cursor-pointer active:scale-[0.98] ${
              filters.stealsOnly
                ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <TrendingDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isZh ? "罕見低價" : "Rare Lows"}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ googleOnly: !filters.googleOnly })}
            title={
              isZh
                ? "只顯示直接來自 Google Flights 的驗證票價"
                : "Show only Google Flights-verified fares"
            }
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition shrink-0 cursor-pointer active:scale-[0.98] ${
              filters.googleOnly
                ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{isZh ? "Google 驗證" : "Google Verified"}</span>
          </button>

          {onWatchlistOnlyToggle && (watchedCount > 0 || watchlistOnly) && (
            <button
              type="button"
              onClick={onWatchlistOnlyToggle}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition shrink-0 cursor-pointer active:scale-[0.98] ${
                watchlistOnly
                  ? "border-amber-500 bg-amber-500/12 text-amber-700 dark:text-amber-400"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${watchlistOnly ? "fill-current" : ""}`} strokeWidth={1.75} />
              <span>{isZh ? "已追蹤" : "Saved"}</span>
              <span className="text-[10px] opacity-75 tabular-nums">{watchedCount}</span>
            </button>
          )}

          {/* Public Holidays Popover */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setHolidayOpen((v) => !v);
                setMoreOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition cursor-pointer ${
                activeHoliday
                  ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>
                {activeHoliday
                  ? isZh
                    ? activeHoliday.labelZh
                    : activeHoliday.labelEn
                  : isZh
                    ? "公眾假期"
                    : "Holidays"}
              </span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {holidayOpen && (
              <>
                <div
                  className="fixed inset-0 bg-zinc-950/50 backdrop-blur-[1px] z-40 sm:hidden"
                  onClick={() => setHolidayOpen(false)}
                />
                <div className="fixed inset-x-0 bottom-0 rounded-t-2xl sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-64 sm:rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-3 pb-6 sm:p-1.5 shadow-2xl z-50 space-y-1 sm:space-y-0.5">
                  <div className="flex items-center justify-between px-2 pb-2 border-b border-zinc-100 dark:border-zinc-800 sm:hidden">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {isZh ? "選擇公眾假期" : "Select Public Holiday"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHolidayOpen(false)}
                      className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 cursor-pointer"
                      aria-label={isZh ? "關閉" : "Close"}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {PUBLIC_HOLIDAY_PRESETS.map((h) => {
                    const active = filters.holidayId === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => applyHoliday(h.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 sm:py-2 rounded-lg text-left text-xs transition cursor-pointer ${
                          active
                            ? "bg-blue-600/10 text-blue-700 dark:text-blue-400 font-medium"
                            : "hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200"
                        }`}
                      >
                        <span>{isZh ? h.labelZh : h.labelEn}</span>
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {isZh ? h.tipZh : h.tipEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* More Filters Popover */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setMoreOpen((v) => !v);
                setHolidayOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition cursor-pointer ${
                moreActiveCount > 0
                  ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isZh ? "更多條件" : "Filters"}</span>
              {moreActiveCount > 0 && (
                <span className="px-1.5 rounded-full bg-blue-600 text-white text-[10px] font-semibold">
                  {moreActiveCount}
                </span>
              )}
            </button>

            {moreOpen && (
              <>
                <div
                  className="fixed inset-0 bg-zinc-950/50 backdrop-blur-[1px] z-40 sm:hidden"
                  onClick={() => setMoreOpen(false)}
                />
                <div className="fixed inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-2xl sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-80 sm:max-h-none sm:rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 pb-7 sm:pb-4 shadow-2xl z-50 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800 sm:hidden">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {isZh ? "更多篩選條件" : "More Filters"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMoreOpen(false)}
                      className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 cursor-pointer"
                      aria-label={isZh ? "關閉" : "Close"}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                {/* Mobile Currency Selector (hidden on sm+ since it's in HeaderBar) */}
                <div className="space-y-1.5 sm:hidden">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {isZh ? "顯示貨幣" : "Currency"}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onCurrencyChange(c)}
                        className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          currency === c
                            ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {isZh ? "航空公司類型" : "Carrier Type"}
                  </p>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900">
                    {(["all", "FSC", "LCC"] as const).map((car) => (
                      <button
                        key={car}
                        type="button"
                        onClick={() => onChange({ carrier: car })}
                        className={`py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                          filters.carrier === car
                            ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-2xs"
                            : "text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {car === "all"
                          ? isZh
                            ? "全部"
                            : "All"
                          : car === "FSC"
                            ? isZh
                              ? "傳統航空"
                              : "FSC"
                            : isZh
                              ? "廉航"
                              : "LCC"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {isZh ? "旅程日數" : "Trip Duration"}
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {durations.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onChange({ duration: d.id })}
                        className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          filters.duration === d.id
                            ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
                        }`}
                      >
                        {isZh ? d.zh : d.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <span>
                      {isZh ? `預算上限 (${currency})` : `Max Budget (${currency})`}
                    </span>
                    {filters.maxBudgetHkd !== null && (
                      <button
                        type="button"
                        onClick={() => onChange({ maxBudgetHkd: null })}
                        className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {isZh ? "清除" : "Clear"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[1200, 2000, 3500, 5000].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() =>
                          onChange({
                            maxBudgetHkd: filters.maxBudgetHkd === b ? null : b,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs tabular-nums cursor-pointer ${
                          filters.maxBudgetHkd === b
                            ? "bg-blue-600 text-white font-medium"
                            : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        ≤{formatPrice(b, currency)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {isZh ? "出發日期區間" : "Travel Window"}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) =>
                        onChange({ startDate: e.target.value, holidayId: "" })
                      }
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) =>
                        onChange({ endDate: e.target.value, holidayId: "" })
                      }
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-xs"
                    />
                  </div>

                  <label
                    className={`flex items-start gap-2 pt-1 text-xs ${
                      dataSource === "demo"
                        ? "text-zinc-700 dark:text-zinc-300 cursor-pointer"
                        : "text-zinc-400 dark:text-zinc-500 cursor-not-allowed"
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={dataSource !== "demo"}
                      checked={dataSource === "demo" ? filters.noRedEye : false}
                      onChange={(e) => onChange({ noRedEye: e.target.checked })}
                      className="mt-0.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-600 disabled:opacity-50"
                    />
                    <span className="leading-snug">
                      {isZh ? "避開紅眼航班" : "Exclude red-eye flights"}
                      {dataSource !== "demo" && (
                        <span className="block text-[10px] text-zinc-400 dark:text-zinc-500">
                          {isZh
                            ? "即時探索 API 暫未提供起飛時間"
                            : "Departure clock times unavailable in live explore"}
                        </span>
                      )}
                    </span>
                  </label>
                </div>

                {activeFilterCount > 0 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!presetName.trim()) return;
                      onSavePreset(presetName.trim());
                      setPresetName("");
                      setMoreOpen(false);
                    }}
                    className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder={isZh ? "儲存篩選組合…" : "Save preset name…"}
                      className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer"
                      >
                        {isZh ? "儲存" : "Save"}
                      </button>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>

          <select
            aria-label={isZh ? "排序方式" : "Sort by"}
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value as SortOption })}
            className="h-9 px-2.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 shrink-0 cursor-pointer"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>
                {isZh ? `排序：${SORT_LABELS[key].zh}` : `Sort: ${SORT_LABELS[key].en}`}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 h-9 px-2.5 rounded-full text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{isZh ? "重設" : "Reset"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
