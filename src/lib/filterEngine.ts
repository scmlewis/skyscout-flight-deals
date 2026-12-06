import type {
  CarrierType,
  FareDateChip,
  OriginCode,
  RegionKey,
  RouteDeal,
  SortOption,
} from "@/types/flight";

export type DurationBucket = "all" | "short" | "medium" | "long";

export interface FilterState {
  origin: OriginCode;
  query: string;
  regions: RegionKey[];
  startDate: string;
  endDate: string;
  holidayId: string;
  maxBudgetHkd: number | null;
  duration: DurationBucket;
  directOnly: boolean;
  carrier: "all" | CarrierType;
  includeBag20kg: boolean;
  noRedEye: boolean;
  stealsOnly: boolean;
  googleOnly: boolean;
  sort: SortOption;
}

export const DEFAULT_FILTERS: FilterState = {
  origin: "HKG",
  query: "",
  regions: [],
  startDate: "",
  endDate: "",
  holidayId: "",
  maxBudgetHkd: null,
  duration: "all",
  directOnly: false,
  carrier: "all",
  includeBag20kg: false,
  noRedEye: false,
  stealsOnly: false,
  googleOnly: false,
  sort: "deal_score_desc",
};

export interface EvaluatedDeal {
  deal: RouteDeal;
  matchingChips: FareDateChip[];
  bestChip: FareDateChip;
  bestPriceHkd: number; // Effective price (with or without 20kg bag)
  discountPct: number; // Positive integer e.g. 34 means 34% below 90d median
  wowDeltaHkd: number; // Negative = cheaper than last week
  dealScore: number; // 0-99 composite value score
  isSteal: boolean;
}

export function chipEffectivePrice(chip: FareDateChip, includeBag: boolean): number {
  return chip.basePriceHkd + (includeBag ? chip.bagFee20kgHkd : 0);
}

export function evaluateDeals(deals: RouteDeal[], f: FilterState): EvaluatedDeal[] {
  const q = f.query.trim().toLowerCase();
  const results: EvaluatedDeal[] = [];
  // Exclude departed / <48h imminent spike fares so stale snapshot dates never mislead users
  const minDateObj = new Date();
  minDateObj.setUTCDate(minDateObj.getUTCDate() + 2);
  const minDepartIso = minDateObj.toISOString().slice(0, 10);

  for (const deal of deals) {
    // 1. Region filter
    if (f.regions.length > 0 && !f.regions.includes(deal.region)) continue;

    // 2. Keyword search (Chinese, English, Country, IATA)
    if (q) {
      const hay = `${deal.cityZh} ${deal.cityEn} ${deal.countryZh} ${deal.countryEn} ${deal.destination}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    // 3. Filter chips
    const matchingChips = deal.chips.filter((chip) => {
      if (chip.departDate < minDepartIso) return false;
      if (f.googleOnly && chip.source !== "google") return false;
      if (f.directOnly && chip.stops > 0) return false;
      if (f.carrier !== "all" && chip.carrierType !== f.carrier) return false;
      if (f.noRedEye && chip.isRedEye) return false;

      if (f.duration === "short" && (chip.days < 3 || chip.days > 4)) return false;
      if (f.duration === "medium" && (chip.days < 5 || chip.days > 8)) return false;
      if (f.duration === "long" && chip.days < 9) return false;

      if (f.startDate && chip.departDate < f.startDate) return false;
      if (f.endDate && chip.returnDate > f.endDate) return false;
      if (f.holidayId && chip.holidayTag !== f.holidayId) return false;

      const effPrice = chipEffectivePrice(chip, f.includeBag20kg);
      if (f.maxBudgetHkd !== null && effPrice > f.maxBudgetHkd) return false;

      if (f.stealsOnly && chip.tier !== "steal") return false;
      return true;
    });

    if (matchingChips.length === 0) continue;

    // Find best chip by effective price
    let bestChip = matchingChips[0];
    let bestPriceHkd = chipEffectivePrice(bestChip, f.includeBag20kg);
    for (const c of matchingChips) {
      const p = chipEffectivePrice(c, f.includeBag20kg);
      if (p < bestPriceHkd) {
        bestPriceHkd = p;
        bestChip = c;
      }
    }

    const baseline = deal.median90dHkd + (f.includeBag20kg ? 260 : 0);
    const discountPct = Math.round(((baseline - bestPriceHkd) / baseline) * 100);
    const wowDeltaHkd = bestChip.basePriceHkd - deal.lastWeekLowestHkd;
    const isSteal = bestChip.tier === "steal" || discountPct >= 34;

    // Composite Deal Score (0-99): rewards big % discount, direct flights, FSC value, and low absolute cost
    const directBonus = bestChip.stops === 0 ? 10 : 0;
    const fscBonus = bestChip.carrierType === "FSC" ? 8 : 0;
    const rawScore = 50 + discountPct * 1.15 + directBonus + fscBonus;
    const dealScore = Math.max(40, Math.min(99, Math.round(rawScore)));

    results.push({
      deal,
      matchingChips,
      bestChip,
      bestPriceHkd,
      discountPct,
      wowDeltaHkd,
      dealScore,
      isSteal,
    });
  }

  // 4. Sort
  results.sort((a, b) => {
    switch (f.sort) {
      case "price_asc":
        return a.bestPriceHkd - b.bestPriceHkd;
      case "discount_desc":
        return b.discountPct - a.discountPct || a.bestPriceHkd - b.bestPriceHkd;
      case "deal_score_desc":
        return b.dealScore - a.dealScore || a.bestPriceHkd - b.bestPriceHkd;
      case "duration_asc":
        return a.bestChip.flightMinutes - b.bestChip.flightMinutes || a.bestPriceHkd - b.bestPriceHkd;
      case "soonest":
        return a.bestChip.departDate.localeCompare(b.bestChip.departDate);
    }
  });

  return results;
}

export function serializeFiltersToQuery(
  f: FilterState,
  extras?: { view?: string; currency?: string; locale?: string }
): string {
  const params = new URLSearchParams();
  if (f.origin !== DEFAULT_FILTERS.origin) params.set("from", f.origin);
  if (f.query) params.set("q", f.query);
  if (f.regions.length > 0) params.set("r", f.regions.join(","));
  if (f.startDate) params.set("f", f.startDate);
  if (f.endDate) params.set("t", f.endDate);
  if (f.holidayId) params.set("hol", f.holidayId);
  if (f.maxBudgetHkd !== null) params.set("max", String(f.maxBudgetHkd));
  if (f.duration !== "all") params.set("dur", f.duration);
  if (f.directOnly) params.set("dir", "1");
  if (f.carrier !== "all") params.set("car", f.carrier);
  if (f.includeBag20kg) params.set("bag", "1");
  if (f.noRedEye) params.set("nre", "1");
  if (f.stealsOnly) params.set("z", "1");
  if (f.googleOnly) params.set("gf", "1");
  if (f.sort !== DEFAULT_FILTERS.sort) params.set("sort", f.sort);
  if (extras?.view && extras.view !== "grid") params.set("view", extras.view);
  if (extras?.currency && extras.currency !== "HKD") params.set("cur", extras.currency);
  if (extras?.locale && extras.locale !== "zh-HK") params.set("lang", extras.locale);
  const str = params.toString();
  return str ? `?${str}` : "";
}

export function parseFiltersFromSearchParams(sp: URLSearchParams): FilterState {
  const originParam = sp.get("from") as OriginCode | null;
  const validOrigins: OriginCode[] = ["HKG", "SZX"];
  const origin: OriginCode =
    originParam && validOrigins.includes(originParam) ? originParam : "HKG";

  const validRegions: RegionKey[] = [
    "japan",
    "southeast_asia",
    "northeast_asia",
    "europe",
    "americas_oceania",
    "south_asia_me",
  ];
  const regions = (sp.get("r") ?? "")
    .split(",")
    .filter((r): r is RegionKey => validRegions.includes(r as RegionKey));

  const maxRaw = sp.get("max");
  const maxParsed = maxRaw ? Number(maxRaw) : null;
  const maxBudgetHkd =
    maxParsed !== null && Number.isFinite(maxParsed) && maxParsed > 0 ? maxParsed : null;

  const durRaw = sp.get("dur") as DurationBucket | null;
  const duration: DurationBucket =
    durRaw && ["all", "short", "medium", "long"].includes(durRaw) ? durRaw : "all";

  const carRaw = sp.get("car");
  const carrier: "all" | CarrierType =
    carRaw === "FSC" || carRaw === "LCC" ? carRaw : "all";

  const sortRaw = sp.get("sort") as SortOption | null;
  const validSorts: SortOption[] = [
    "price_asc",
    "discount_desc",
    "deal_score_desc",
    "duration_asc",
    "soonest",
  ];
  const sort: SortOption =
    sortRaw && validSorts.includes(sortRaw) ? sortRaw : DEFAULT_FILTERS.sort;

  return {
    origin,
    query: sp.get("q") ?? "",
    regions,
    startDate: sp.get("f") ?? "",
    endDate: sp.get("t") ?? "",
    holidayId: sp.get("hol") ?? "",
    maxBudgetHkd,
    duration,
    directOnly: sp.get("dir") === "1",
    carrier,
    includeBag20kg: sp.get("bag") === "1",
    noRedEye: sp.get("nre") === "1",
    stealsOnly: sp.get("z") === "1",
    googleOnly: sp.get("gf") === "1",
    sort,
  };
}
