"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getDealsForOrigin } from "@/data/deals";
import {
  chipEffectivePrice,
  DEFAULT_FILTERS,
  evaluateDeals,
  parseFiltersFromSearchParams,
  serializeFiltersToQuery,
  type EvaluatedDeal,
  type FilterState,
} from "@/lib/filterEngine";
import { HeaderBar, type ViewMode } from "@/components/HeaderBar";
import { FilterBar } from "@/components/FilterBar";
import { DepartureBoardStrip } from "@/components/DepartureBoardStrip";
import { TopStealsStrip } from "@/components/TopStealsStrip";
import { DealCard } from "@/components/DealCard";
import { DetailDrawer } from "@/components/DetailDrawer";
import { AboutModal } from "@/components/AboutModal";
import { PriceMapView } from "@/components/PriceMapView";
import { LeaveOptimizerView } from "@/components/LeaveOptimizerView";
import type { DataSourceMode, DealsFetchResult } from "@/lib/providers/flightProvider";
import type {
  CurrencyCode,
  FareDateChip,
  Locale,
  OriginCode,
  RegionKey,
  RouteDeal,
  SavedFilterPreset,
} from "@/types/flight";
import { ArrowUp, Briefcase, Check, HelpCircle, Search, X } from "lucide-react";

const SAVED_FILTERS_KEY = "skyscout-saved-filters-v1";
const WATCHLIST_KEY = "skyscout-watchlist-v1";
const LOCALE_KEY = "skyscout-locale-v1";
const CURRENCY_KEY = "skyscout-currency-v1";
const VALID_CURRENCIES: CurrencyCode[] = ["HKD", "CNY", "MOP", "TWD", "SGD", "USD", "JPY"];
const VALID_VIEWS: ViewMode[] = ["grid", "map", "leave"];

interface FlightDealsAppProps {
  initialSnapshots?: Partial<Record<OriginCode, DealsFetchResult>>;
}

export function FlightDealsApp({ initialSnapshots }: FlightDealsAppProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromSearchParams(new URLSearchParams(searchParams.toString()))
  );
  const [locale, setLocale] = useState<Locale>(() => {
    const lang = searchParams.get("lang");
    return lang === "en" || lang === "zh-HK" ? lang : "zh-HK";
  });
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const cur = searchParams.get("cur") as CurrencyCode | null;
    return cur && VALID_CURRENCIES.includes(cur) ? cur : "HKD";
  });
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [selectedDeal, setSelectedDeal] = useState<EvaluatedDeal | null>(null);
  const [selectedInitialChip, setSelectedInitialChip] = useState<FareDateChip | null>(null);

  const [savedPresets, setSavedPresets] = useState<SavedFilterPreset[]>([]);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [watchlistOnly, setWatchlistOnly] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const v = searchParams.get("view") as ViewMode | null;
    return v && VALID_VIEWS.includes(v) ? v : "grid";
  });
  const [liveDealsOverride, setLiveDealsOverride] = useState<{
    origin: string;
    source: DataSourceMode;
    fetchedAt?: string;
    deals: RouteDeal[];
  } | null>(() => {
    const snap = initialSnapshots?.[filters.origin];
    return snap
      ? {
          origin: snap.origin,
          source: snap.source,
          fetchedAt: snap.fetchedAt,
          deals: snap.deals,
        }
      : null;
  });
  const [altHubDeals, setAltHubDeals] = useState<{
    origin: OriginCode;
    deals: RouteDeal[];
  } | null>(() => {
    const altOrigin: OriginCode = filters.origin === "HKG" ? "SZX" : "HKG";
    const snap = initialSnapshots?.[altOrigin];
    return snap ? { origin: altOrigin, deals: snap.deals } : null;
  });

  const isZh = locale === "zh-HK";

  // Hydrate theme, locale, currency, and saved filters from localStorage (URL params take priority)
  useEffect(() => {
    try {
      const isDark = document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");

      if (!searchParams.get("lang")) {
        const storedLocale = localStorage.getItem(LOCALE_KEY);
        if (storedLocale === "en" || storedLocale === "zh-HK") {
          setLocale(storedLocale);
        }
      }

      if (!searchParams.get("cur")) {
        const storedCurrency = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
        if (storedCurrency && VALID_CURRENCIES.includes(storedCurrency)) {
          setCurrency(storedCurrency);
        }
      }

      const rawPresets = localStorage.getItem(SAVED_FILTERS_KEY);
      if (rawPresets) setSavedPresets(JSON.parse(rawPresets));

      const rawWatch = localStorage.getItem(WATCHLIST_KEY);
      if (rawWatch) setWatchedIds(JSON.parse(rawWatch));
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync filters, viewMode, currency, and locale to URL
  useEffect(() => {
    const qs = serializeFiltersToQuery(filters, {
      view: viewMode,
      currency,
      locale,
    });
    router.replace(`/${qs}`, { scroll: false });
  }, [filters, viewMode, currency, locale, router]);

  // Show Back-to-Top button after scrolling down
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 550);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sync origin + alt-hub snapshots (uses SSR-provided snapshots immediately, fetches /api/deals only if missing)
  useEffect(() => {
    let active = true;
    const altOrigin: OriginCode = filters.origin === "HKG" ? "SZX" : "HKG";

    const ssrPrimary = initialSnapshots?.[filters.origin];
    if (ssrPrimary) {
      setLiveDealsOverride({
        origin: ssrPrimary.origin,
        source: ssrPrimary.source,
        fetchedAt: ssrPrimary.fetchedAt,
        deals: ssrPrimary.deals,
      });
    } else {
      fetch(`/api/deals?origin=${filters.origin}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              origin: string;
              source: DataSourceMode;
              fetchedAt?: string;
              deals: RouteDeal[];
            } | null
          ) => {
            if (!active || !data || !data.deals) return;
            setLiveDealsOverride({
              origin: data.origin,
              source: data.source,
              fetchedAt: data.fetchedAt,
              deals: data.deals,
            });
          }
        )
        .catch(() => {
          // stay on local snapshot
        });
    }

    const ssrAlt = initialSnapshots?.[altOrigin];
    if (ssrAlt) {
      setAltHubDeals({ origin: altOrigin, deals: ssrAlt.deals });
    } else {
      fetch(`/api/deals?origin=${altOrigin}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { origin: OriginCode; deals: RouteDeal[] } | null) => {
          if (!active || !data || !data.deals) return;
          setAltHubDeals({ origin: altOrigin, deals: data.deals });
        })
        .catch(() => {
          // ignore alt hub fetch errors
        });
    }

    return () => {
      active = false;
    };
  }, [filters.origin, initialSnapshots]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const updateFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setWatchlistOnly(false);
    setFilters({ ...DEFAULT_FILTERS, origin: filters.origin });
  };

  const toggleWatch = (routeId: string) => {
    setWatchedIds((prev) => {
      const exists = prev.includes(routeId);
      const next = exists ? prev.filter((id) => id !== routeId) : [routeId, ...prev];
      try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (next.length === 0) setWatchlistOnly(false);
      showToast(
        exists
          ? isZh
            ? "已取消追蹤此航線"
            : "Removed from watchlist"
          : isZh
            ? "已加入追蹤清單 ★"
            : "Added to watchlist ★"
      );
      return next;
    });
  };

  const handleLocaleToggle = () => {
    setLocale((prev) => {
      const next: Locale = prev === "zh-HK" ? "en" : "zh-HK";
      try {
        localStorage.setItem(LOCALE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrency(next);
    try {
      localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleSelectDeal = (item: EvaluatedDeal, initialChip?: FareDateChip) => {
    setSelectedDeal(item);
    setSelectedInitialChip(initialChip ?? null);
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("skyscout-theme", next);
    } catch {
      // ignore
    }
  };

  const originDeals = useMemo(() => {
    if (liveDealsOverride && liveDealsOverride.origin === filters.origin) {
      return liveDealsOverride.deals;
    }
    return getDealsForOrigin(filters.origin);
  }, [filters.origin, liveDealsOverride]);

  const dataSource: DataSourceMode =
    liveDealsOverride && liveDealsOverride.origin === filters.origin
      ? liveDealsOverride.source
      : "demo";

  const updatedDate: string | null =
    liveDealsOverride &&
    liveDealsOverride.origin === filters.origin &&
    liveDealsOverride.fetchedAt
      ? liveDealsOverride.fetchedAt.slice(0, 10)
      : null;

  const watchedSet = useMemo(() => new Set(watchedIds), [watchedIds]);
  const originWatchedCount = useMemo(
    () => originDeals.filter((d) => watchedSet.has(d.id)).length,
    [originDeals, watchedSet]
  );

  const regionCounts = useMemo(() => {
    const counts: Record<RegionKey, number> = {
      japan: 0,
      southeast_asia: 0,
      northeast_asia: 0,
      europe: 0,
      americas_oceania: 0,
      south_asia_me: 0,
    };
    for (const d of originDeals) counts[d.region] += 1;
    return counts;
  }, [originDeals]);

  const evaluated = useMemo(() => {
    const all = evaluateDeals(originDeals, filters);
    return watchlistOnly ? all.filter((e) => watchedSet.has(e.deal.id)) : all;
  }, [originDeals, filters, watchlistOnly, watchedSet]);

  const altHubComparison = useMemo(() => {
    if (!selectedDeal || !altHubDeals) return null;
    const match = altHubDeals.deals.find(
      (d) => d.destination === selectedDeal.deal.destination && d.chips.length > 0
    );
    if (!match) return null;
    const lowestPriceHkd = Math.min(
      ...match.chips.map((c) => chipEffectivePrice(c, filters.includeBag20kg))
    );
    return {
      origin: altHubDeals.origin,
      lowestPriceHkd,
      dateCount: match.chips.length,
    };
  }, [selectedDeal, altHubDeals, filters.includeBag20kg]);

  // In Holidays view, ignore single-holiday/date-window locks so all holiday windows stay populated
  const leaveEvaluated = useMemo(() => {
    if (!filters.holidayId && !filters.startDate && !filters.endDate) {
      return evaluated;
    }
    return evaluateDeals(originDeals, {
      ...filters,
      holidayId: "",
      startDate: "",
      endDate: "",
    });
  }, [originDeals, filters, evaluated]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.query) n++;
    if (filters.regions.length > 0) n++;
    if (filters.startDate || filters.endDate) n++;
    if (filters.maxBudgetHkd !== null) n++;
    if (filters.duration !== "all") n++;
    if (filters.directOnly) n++;
    if (filters.carrier !== "all") n++;
    if (filters.includeBag20kg) n++;
    if (filters.noRedEye) n++;
    if (filters.stealsOnly) n++;
    return n;
  }, [filters]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(
        isZh ? "連結已複製，可以貼俾朋友格價！" : "Search link copied to clipboard!"
      );
    } catch {
      showToast(isZh ? "請直接複製瀏覽器網址" : "Copy the URL from your address bar");
    }
  };

  const handleSavePreset = (name: string) => {
    const next: SavedFilterPreset = {
      id: `${Date.now()}`,
      name,
      queryString: serializeFiltersToQuery(filters),
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...savedPresets].slice(0, 8);
    setSavedPresets(updated);
    localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(updated));
    showToast(isZh ? `已儲存篩選「${name}」` : `Saved preset "${name}"`);
  };

  const applyPreset = (preset: SavedFilterPreset) => {
    const sp = new URLSearchParams(preset.queryString.replace(/^\?/, ""));
    setFilters(parseFiltersFromSearchParams(sp));
  };

  const deletePreset = (id: string) => {
    const updated = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(updated);
    localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(updated));
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      {/* Row 1: Compact Sticky Header */}
      <HeaderBar
        origin={filters.origin}
        onOriginChange={(origin) => updateFilters({ origin })}
        query={filters.query}
        onQueryChange={(query) => updateFilters({ query })}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        locale={locale}
        onLocaleToggle={handleLocaleToggle}
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        theme={theme}
        onThemeToggle={toggleTheme}
        onShare={handleShare}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Row 2: Full-Width Horizontal Filter Bar (sticky on md+, scrolls away cleanly on mobile) */}
      <FilterBar
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
        locale={locale}
        currency={currency}
        onCurrencyChange={handleCurrencyChange}
        regionCounts={regionCounts}
        activeFilterCount={activeFilterCount + (watchlistOnly ? 1 : 0)}
        dataSource={dataSource}
        watchedCount={originWatchedCount}
        watchlistOnly={watchlistOnly}
        onWatchlistOnlyToggle={() => setWatchlistOnly((v) => !v)}
        onSavePreset={handleSavePreset}
      />

      {/* Main Full-Width Content Canvas */}
      <main className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 py-6 flex-1 space-y-7">
        {/* Mobile Search Bar (< md) */}
        <div className="relative md:hidden">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => updateFilters({ query: e.target.value })}
            placeholder={
              isZh
                ? "搜尋目的地（大阪、tokyo、LHR）…"
                : "Search destination (Osaka, tokyo, LHR)…"
            }
            className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a2e] text-sm"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => updateFilters({ query: "" })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Saved Presets Strip (only when presets exist) */}
        {savedPresets.length > 0 && (
          <div className="flex items-center flex-wrap gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">
              {isZh ? "已儲存：" : "Saved:"}
            </span>
            {savedPresets.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 pl-2.5 pr-1.5 py-1 text-xs font-medium text-sky-700 dark:text-sky-300"
              >
                <button
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="hover:underline cursor-pointer"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => deletePreset(p.id)}
                  className="p-0.5 rounded-full hover:bg-sky-500/20 cursor-pointer"
                  aria-label="Remove preset"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Active View */}
        {viewMode === "map" ? (
          <PriceMapView
            origin={filters.origin}
            items={evaluated}
            selectedRegions={filters.regions}
            dataSource={dataSource}
            locale={locale}
            currency={currency}
            includeBag20kg={filters.includeBag20kg}
            theme={theme}
            onSelect={handleSelectDeal}
          />
        ) : viewMode === "leave" ? (
          <LeaveOptimizerView
            items={leaveEvaluated}
            locale={locale}
            currency={currency}
            includeBag20kg={filters.includeBag20kg}
            dataSource={dataSource}
            onSelect={handleSelectDeal}
          />
        ) : (
          <>
            {/* Airport Departure Board Context Strip */}
            <DepartureBoardStrip
              origin={filters.origin}
              routeCount={evaluated.length}
              lowestPriceHkd={
                evaluated.length > 0
                  ? Math.min(...evaluated.map((e) => e.bestPriceHkd))
                  : null
              }
              updatedDate={updatedDate}
              currency={currency}
              locale={locale}
              onJumpToHolidays={() => setViewMode("leave")}
            />

            {/* Editorial Spotlight: Today's Top 3 Steals */}
            {!filters.query && evaluated.length >= 3 && (
              <TopStealsStrip
                items={evaluated}
                locale={locale}
                currency={currency}
                includeBag20kg={filters.includeBag20kg}
                onSelect={handleSelectDeal}
              />
            )}

            {/* Main 3-Column Bento Grid Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {isZh
                      ? `全部航線 (${evaluated.length})`
                      : `All Routes (${evaluated.length})`}
                  </h2>
                  {filters.includeBag20kg && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600/10 text-blue-700 dark:text-blue-400 text-[11px] font-medium">
                      <Briefcase className="h-3 w-3" />
                      {isZh ? "已計入 20kg 寄艙行李" : "20kg bag included"}
                    </span>
                  )}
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
                        ? "示範票價 (未連接即時 API)"
                        : "Demo Fares"
                      : dataSource === "hybrid"
                        ? isZh
                          ? "即時票價 · Google + Travelpayouts"
                          : "Live · Google + Travelpayouts"
                        : dataSource === "serpapi"
                          ? isZh
                            ? "即時票價 · Google Flights"
                            : "Live · Google Flights"
                          : isZh
                            ? "即時票價 · Travelpayouts"
                            : "Live · Travelpayouts"}
                  </span>
                </div>
                <span className="text-xs text-zinc-400 dark:text-zinc-500">
                  {isZh
                    ? "點擊航線查看 90 日走勢 · 點擊日期預選出發日及格價"
                    : "Click route for 90d trend · Click date to inspect & book"}
                </span>
              </div>

              {evaluated.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-14 text-center space-y-3">
                  <p className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
                    {isZh ? "未有符合條件嘅航線" : "No matching routes"}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isZh
                      ? "試下放寬預算上限或重設篩選條件。"
                      : "Try adjusting your filters or resetting your search."}
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer"
                  >
                    {isZh ? "重設篩選" : "Reset Filters"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {evaluated.map((item) => (
                    <DealCard
                      key={item.deal.id}
                      item={item}
                      locale={locale}
                      currency={currency}
                      includeBag20kg={filters.includeBag20kg}
                      isWatched={watchedSet.has(item.deal.id)}
                      onToggleWatch={toggleWatch}
                      onSelect={handleSelectDeal}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Compact Footer + About Explainer */}
      <footer className="mt-12 border-t border-zinc-200 dark:border-zinc-800/90 py-8 px-4">
        <div className="mx-auto max-w-[1400px] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="text-center sm:text-left space-y-1">
            <p className="font-medium text-zinc-700 dark:text-zinc-300">
              {isZh
                ? "SkyScout · 港深雙機場航線票價追蹤（HKG × SZX）"
                : "SkyScout · HKG × SZX Multi-Hub Flight Fare Tracker"}
            </p>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
              {isZh
                ? "所示票價為來回連稅參考價，每日 10:00 HKT 自動更新，實際價格以預訂平台為準。"
                : "Reference roundtrip fares auto-updated daily at 10:00 HKT; verify final pricing on the booking provider."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer transition shrink-0"
          >
            <HelpCircle className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span>{isZh ? "使用攻略及原理" : "How SkyScout Works"}</span>
          </button>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      {showBackToTop && !selectedDeal && !aboutOpen && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={isZh ? "返回頂部" : "Back to top"}
          title={isZh ? "返回頂部" : "Back to top"}
          className="fixed bottom-5 right-4 sm:right-6 z-40 h-10 w-10 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md text-zinc-700 dark:text-zinc-200 hover:border-blue-600/50 hover:text-blue-600 dark:hover:text-blue-400 shadow-lg flex items-center justify-center transition cursor-pointer active:scale-95"
        >
          <ArrowUp className="h-4 w-4" strokeWidth={2} />
        </button>
      )}

      {/* About / How It Works Modal */}
      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        locale={locale}
        updatedDate={updatedDate}
      />

      {/* Slide-Over Destination Detail Drawer */}
      <DetailDrawer
        item={selectedDeal}
        initialChip={selectedInitialChip}
        onClose={() => {
          setSelectedDeal(null);
          setSelectedInitialChip(null);
        }}
        locale={locale}
        currency={currency}
        includeBag20kg={filters.includeBag20kg}
        dataSource={dataSource}
        isWatched={selectedDeal ? watchedSet.has(selectedDeal.deal.id) : false}
        onToggleWatch={toggleWatch}
        altHubComparison={altHubComparison}
        onSwitchOrigin={(nextOrigin) => {
          const dest = selectedDeal?.deal.destination;
          updateFilters({ origin: nextOrigin, query: dest ?? "" });
          setSelectedDeal(null);
          setSelectedInitialChip(null);
          showToast(
            isZh
              ? `已切換至 ${nextOrigin} 出發`
              : `Switched departure to ${nextOrigin}`
          );
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium shadow-xl inline-flex items-center gap-2">
          <Check className="h-3.5 w-3.5" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
