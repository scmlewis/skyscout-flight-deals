"use client";

import { useEffect, useState } from "react";
import { formatPrice, getAirlineLabel } from "@/data/airlines";
import { CountryFlag } from "@/components/CountryFlag";
import { getDestinationPhoto } from "@/data/destinationsMedia";
import { buildBookingLinks } from "@/lib/booking";
import { chipEffectivePrice, type EvaluatedDeal } from "@/lib/filterEngine";
import {
  formatChipDate,
  formatDuration,
  formatFullDate,
  formatMonthHeading,
} from "@/lib/i18n";
import { PriceSparkline } from "@/components/PriceSparkline";
import type { DataSourceMode } from "@/lib/providers/flightProvider";
import type { CurrencyCode, FareDateChip, Locale, OriginCode } from "@/types/flight";
import { ArrowRightLeft, Briefcase, Clock, ExternalLink, Plane, Star, X } from "lucide-react";

interface AltHubComparison {
  origin: OriginCode;
  lowestPriceHkd: number;
  dateCount: number;
}

interface DetailDrawerProps {
  item: EvaluatedDeal | null;
  initialChip?: FareDateChip | null;
  onClose: () => void;
  locale: Locale;
  currency: CurrencyCode;
  includeBag20kg: boolean;
  dataSource?: DataSourceMode;
  isWatched?: boolean;
  onToggleWatch?: (routeId: string) => void;
  altHubComparison?: AltHubComparison | null;
  onSwitchOrigin?: (origin: OriginCode) => void;
}

export function DetailDrawer({
  item,
  initialChip,
  onClose,
  locale,
  currency,
  includeBag20kg,
  dataSource = "demo",
  isWatched = false,
  onToggleWatch,
  altHubComparison,
  onSwitchOrigin,
}: DetailDrawerProps) {
  const [selectedChip, setSelectedChip] = useState<FareDateChip | null>(null);

  const isZh = locale === "zh-HK";

  useEffect(() => {
    if (item) {
      setSelectedChip(initialChip ?? item.bestChip);
    }
  }, [item, initialChip]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  // Lock background scroll while drawer is open (prevents iOS background scroll bleed)
  useEffect(() => {
    if (!item) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [item]);

  if (!item) return null;

  const { deal, matchingChips, bestChip, dealScore } = item;
  const activeChip = selectedChip ?? bestChip;
  const activeAirlineName = getAirlineLabel(
    activeChip.airlineCode,
    locale,
    activeChip.airlineName
  );
  const bookingLinks = buildBookingLinks(
    deal.origin,
    deal.destination,
    activeChip.departDate,
    activeChip.returnDate,
    activeChip.stops === 0,
    currency
  );
  const bagAdj = includeBag20kg ? 260 : 0;
  const sparklinePoints = bagAdj
    ? deal.priceHistory.map((p) => ({ ...p, priceHkd: p.priceHkd + bagAdj }))
    : deal.priceHistory;

  const cheapestLcc = deal.chips
    .filter((c) => c.carrierType === "LCC")
    .sort((a, b) => a.basePriceHkd - b.basePriceHkd)[0];
  const cheapestFsc = deal.chips
    .filter((c) => c.carrierType === "FSC")
    .sort((a, b) => a.basePriceHkd - b.basePriceHkd)[0];

  const monthMap = new Map<string, FareDateChip[]>();
  for (const c of matchingChips) {
    const ym = c.departDate.slice(0, 7);
    const list = monthMap.get(ym) ?? [];
    list.push(c);
    monthMap.set(ym, list);
  }

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <div
        className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={isZh ? `${deal.cityZh} 航線詳情` : `${deal.cityEn} route details`}
        className="relative z-10 w-full max-w-xl h-[100dvh] bg-white dark:bg-[#09090b] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Destination Hero Header */}
        <div className="relative h-36 shrink-0 overflow-hidden bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <img
            src={getDestinationPhoto(deal.destination, deal.region, deal.imageUrl)}
            alt={isZh ? deal.cityZh : deal.cityEn}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/45 to-zinc-950/30" />

          <div className="absolute top-3.5 right-4 flex items-center gap-2">
            {onToggleWatch && (
              <button
                type="button"
                onClick={() => onToggleWatch(deal.id)}
                className={`h-9 w-9 rounded-lg backdrop-blur-xs border flex items-center justify-center cursor-pointer transition ${
                  isWatched
                    ? "bg-amber-500/90 border-amber-300/60 text-white"
                    : "bg-zinc-950/70 border-white/15 hover:bg-zinc-950/90 text-white"
                }`}
                aria-label={isWatched ? (isZh ? "取消追蹤" : "Unwatch route") : (isZh ? "追蹤航線" : "Watch route")}
              >
                <Star className={`h-4 w-4 ${isWatched ? "fill-current" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-lg bg-zinc-950/70 backdrop-blur-xs border border-white/15 hover:bg-zinc-950/90 flex items-center justify-center text-white cursor-pointer"
              aria-label={isZh ? "關閉" : "Close"}
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="absolute bottom-3.5 left-4 sm:left-5 right-14">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950/75 backdrop-blur-xs font-mono font-semibold text-white">
                {deal.origin}
                <Plane className="h-2.5 w-2.5 mx-0.5 text-blue-400" />
                {deal.destination}
              </span>
              <span className="text-zinc-300 tabular-nums text-[11px]">
                {isZh ? `評分 ${dealScore}/99` : `Score ${dealScore}/99`}
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-950/70 text-[10px] text-zinc-200">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    dataSource === "demo" ? "bg-orange-400" : "bg-blue-400"
                  }`}
                />
                {dataSource === "demo"
                  ? isZh
                    ? "示範票價"
                    : "Demo"
                  : isZh
                    ? "即時票價"
                    : "Live"}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <CountryFlag countryEn={deal.countryEn} size={20} className="ring-white/30" />
              <h2 className="text-xl font-semibold tracking-tight text-white">
                {isZh ? `${deal.cityZh} · ${deal.countryZh}` : `${deal.cityEn}, ${deal.countryEn}`}
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Content with iOS safe-area bottom clearance */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-20 sm:pb-8 space-y-5">
          <PriceSparkline
            points={sparklinePoints}
            median90dHkd={deal.median90dHkd + bagAdj}
            historicLowHkd={deal.historicLowHkd + bagAdj}
            currentPriceHkd={chipEffectivePrice(activeChip, includeBag20kg)}
            currency={currency}
            locale={locale}
          />

          {/* Cross-Border HKG vs SZX Comparison */}
          {altHubComparison && onSwitchOrigin && (() => {
            const currentLowest = item.bestPriceHkd;
            const delta = currentLowest - altHubComparison.lowestPriceHkd;
            const altLabel =
              altHubComparison.origin === "SZX"
                ? isZh
                  ? "深圳出發 (SZX)"
                  : "Shenzhen (SZX)"
                : isZh
                  ? "香港出發 (HKG)"
                  : "Hong Kong (HKG)";
            return (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 px-3.5 py-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <ArrowRightLeft className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>{isZh ? `對比${altLabel}` : `Compare ${altLabel}`}</span>
                    {delta > 30 ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-600/12 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold tabular-nums">
                        {isZh
                          ? `平 ${formatPrice(delta, currency)}`
                          : `Save ${formatPrice(delta, currency)}`}
                      </span>
                    ) : delta < -30 ? (
                      <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-[10px] font-medium tabular-nums">
                        {isZh
                          ? `貴 ${formatPrice(Math.abs(delta), currency)}`
                          : `+${formatPrice(Math.abs(delta), currency)}`}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {isZh
                      ? `最低 ${formatPrice(altHubComparison.lowestPriceHkd, currency)} · ${altHubComparison.dateCount} 個出發日期`
                      : `From ${formatPrice(altHubComparison.lowestPriceHkd, currency)} · ${altHubComparison.dateCount} dates`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchOrigin(altHubComparison.origin)}
                  className="px-3 py-1.5 rounded-lg border border-blue-600/40 bg-blue-600/10 hover:bg-blue-600/15 text-blue-700 dark:text-blue-300 text-xs font-medium transition cursor-pointer shrink-0"
                >
                  {isZh
                    ? `切換至 ${altHubComparison.origin} →`
                    : `Switch to ${altHubComparison.origin} →`}
                </button>
              </div>
            );
          })()}

          {/* True Cost Comparison */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh ? "行李及航空類型比較" : "Baggage & Carrier Comparison"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {cheapestLcc && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3">
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isZh ? "廉航淨票價" : "LCC Bare Fare"}
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums text-zinc-950 dark:text-white">
                    {formatPrice(cheapestLcc.basePriceHkd, currency)}
                  </div>
                  <div className="text-[10px] text-zinc-400 mt-0.5">
                    {isZh
                      ? `${getAirlineLabel(cheapestLcc.airlineCode, locale, cheapestLcc.airlineName)} · 手提 7kg`
                      : `${getAirlineLabel(cheapestLcc.airlineCode, locale, cheapestLcc.airlineName)} · Carry-on`}
                  </div>
                </div>
              )}

              {cheapestLcc && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3">
                  <div className="text-[11px] text-zinc-600 dark:text-zinc-300 flex items-center gap-1">
                    <Briefcase className="h-3 w-3" />
                    {isZh ? "廉航連 20kg" : "LCC + 20kg Bag"}
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums text-zinc-950 dark:text-white">
                    {formatPrice(cheapestLcc.basePriceHkd + cheapestLcc.bagFee20kgHkd, currency)}
                  </div>
                  <div className="text-[10px] text-zinc-400 mt-0.5 tabular-nums">
                    +{formatPrice(cheapestLcc.bagFee20kgHkd, currency)} {isZh ? "來回寄艙" : "RT bag est."}
                  </div>
                </div>
              )}

              {cheapestFsc && (
                <div className="rounded-xl border border-blue-600/35 bg-blue-600/[0.05] p-3">
                  <div className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                    {isZh ? "傳統航空 (包行李)" : "Full-Service (Bag Incl.)"}
                  </div>
                  <div className="mt-0.5 text-base font-bold tabular-nums text-zinc-950 dark:text-white">
                    {formatPrice(cheapestFsc.basePriceHkd, currency)}
                  </div>
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {isZh
                      ? `${getAirlineLabel(cheapestFsc.airlineCode, locale, cheapestFsc.airlineName)} · 包餐飲寄艙`
                      : `${getAirlineLabel(cheapestFsc.airlineCode, locale, cheapestFsc.airlineName)} · Meals & Bag`}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Selected Itinerary & Booking Links */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                    {isZh ? "已選出發日期" : "Selected Dates"}
                  </p>
                  {activeChip.source === "google" && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-600/12 text-blue-700 dark:text-blue-300 text-[10px] font-semibold">
                      Google Flights
                    </span>
                  )}
                  {activeChip.source === "ota" && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px] font-medium">
                      {isZh ? "OTA 參考價" : "OTA Fare"}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-semibold text-zinc-950 dark:text-white">
                  {formatFullDate(activeChip.departDate, locale)} →{" "}
                  {formatFullDate(activeChip.returnDate, locale)}{" "}
                  <span className="font-normal text-zinc-500 dark:text-zinc-400">
                    ({activeChip.days}{isZh ? "日" : "d"})
                  </span>
                </p>
                <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Plane className="h-3 w-3" />
                    {activeAirlineName} ({activeChip.carrierType})
                  </span>
                  <span>·</span>
                  <span>{activeChip.stops === 0 ? (isZh ? "直航" : "Direct") : (isZh ? "1 程轉機" : "1 stop")}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Clock className="h-3 w-3" />
                    {formatDuration(activeChip.flightMinutes, locale)}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatPrice(chipEffectivePrice(activeChip, includeBag20kg), currency)}
                </div>
                <div className="text-[10px] text-zinc-500">
                  {includeBag20kg ? (isZh ? "連 20kg 行李" : "w/ 20kg bag") : (isZh ? "來回連稅" : "Base RT")}
                </div>
              </div>
            </div>

            {activeChip.source === "ota" && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {isZh
                  ? "此票價來自第三方 OTA 快取（如 Trip.com / Skyscanner），Google Flights 實時票價或有差異。"
                  : "Fare sourced from third-party OTA cache (e.g. Trip.com / Skyscanner); live Google Flights pricing may differ."}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              {bookingLinks.map((link) => {
                const isPrimary =
                  activeChip.source === "ota"
                    ? link.id === "trip" || link.id === "skyscanner"
                    : link.id === "google";
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition active:scale-[0.98] ${
                      isPrimary
                        ? "bg-blue-600 hover:bg-blue-700 text-white"
                        : "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-500"
                    }`}
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* All Matching Dates */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isZh
                ? `全部符合條件日期 (${matchingChips.length}) · 切換出發日期`
                : `All Matching Dates (${matchingChips.length}) · Switch Dates`}
            </h3>
            <div className="space-y-2.5">
              {Array.from(monthMap.entries()).map(([ym, chips]) => (
                <div key={ym} className="space-y-1.5">
                  <div className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                    {formatMonthHeading(ym, locale)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {chips.map((c) => {
                      const selected =
                        c.departDate === activeChip.departDate &&
                        c.returnDate === activeChip.returnDate;
                      return (
                        <button
                          key={`${c.departDate}-${c.returnDate}`}
                          type="button"
                          onClick={() => setSelectedChip(c)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] transition cursor-pointer ${
                            selected
                              ? "border-blue-600 bg-blue-600 text-white font-semibold"
                              : c.tier === "steal"
                                ? "border-orange-600/35 bg-orange-600/10 text-orange-700 dark:text-orange-400"
                                : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                          }`}
                        >
                          <span>{formatChipDate(c.departDate, locale)}</span>
                          <span className="font-semibold tabular-nums">
                            {formatPrice(chipEffectivePrice(c, includeBag20kg), currency)}
                          </span>
                          <span className="opacity-70">{c.days}{isZh ? "日" : "d"}</span>
                          {c.source && (
                            <span
                              className={`px-1 rounded text-[9px] font-semibold leading-tight ${
                                selected
                                  ? "bg-white/20 text-white"
                                  : c.source === "google"
                                    ? "bg-blue-600/15 text-blue-700 dark:text-blue-300"
                                    : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                              }`}
                            >
                              {c.source === "google" ? "Google" : "OTA"}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
