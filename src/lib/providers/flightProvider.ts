import { AIRLINES } from "@/data/airlines";
import { getDealsForOrigin } from "@/data/deals";
import hkgSnapshot from "@/data/snapshots/HKG.json";
import szxSnapshot from "@/data/snapshots/SZX.json";
import { matchHolidayTag } from "@/lib/holidays";
import type {
  FareDateChip,
  OriginCode,
  PriceTier,
  RegionKey,
  RouteDeal,
} from "@/types/flight";

export type DataSourceMode = "hybrid" | "serpapi" | "travelpayouts" | "demo";

const SNAPSHOT_MAX_AGE_MS = 26 * 60 * 60 * 1000; // 26 hours (daily cron + 2h buffer)
const STATIC_SNAPSHOTS: Record<OriginCode, DealsFetchResult> = {
  HKG: hkgSnapshot as unknown as DealsFetchResult,
  SZX: szxSnapshot as unknown as DealsFetchResult,
};

function readFreshSnapshot(origin: OriginCode): DealsFetchResult | null {
  try {
    const parsed = STATIC_SNAPSHOTS[origin];
    if (!parsed || !Array.isArray(parsed.deals) || parsed.deals.length === 0) return null;
    const ageMs = Date.now() - new Date(parsed.fetchedAt).getTime();
    if (!Number.isFinite(ageMs) || ageMs > SNAPSHOT_MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

const ORIGIN_GL_MAP: Record<OriginCode, string> = {
  HKG: "hk",
  SZX: "hk",
};

export interface DealsFetchResult {
  origin: OriginCode;
  source: DataSourceMode;
  fetchedAt: string;
  deals: RouteDeal[];
}

// ---------------------------------------------------------------------------
// 1. SerpApi — Google Travel Explore (100% Google Flights Match for HK/APAC)
// ---------------------------------------------------------------------------
interface SerpExploreDestination {
  name?: string;
  country?: string;
  destination_airport?: { code?: string };
  gps_coordinates?: { latitude?: number; longitude?: number };
  start_date?: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD
  flight_price?: number;
  airline?: string;
  airline_code?: string;
  number_of_stops?: number;
  flight_duration?: number; // minutes
  thumbnail?: string;
}

function daysBetween(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T00:00:00Z`).getTime();
  const e = new Date(`${endIso}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((e - s) / 86400000));
}

function classifyTier(priceHkd: number, medianHkd: number): PriceTier {
  const discount = (medianHkd - priceHkd) / Math.max(1, medianHkd);
  if (discount >= 0.34) return "steal";
  if (discount >= 0.22) return "great";
  if (discount >= 0.12) return "good";
  return "standard";
}

function inferRegion(country: string, lat: number, lng: number): RegionKey {
  const c = country.trim().toLowerCase();
  if (c === "japan" || c === "日本") return "japan";
  if (
    ["taiwan", "台灣", "臺灣", "south korea", "korea", "韓國", "南韓", "china", "中國", "hong kong", "macau"].includes(
      c
    )
  ) {
    return "northeast_asia";
  }
  if (lat >= 34 && lng >= -15 && lng <= 45) return "europe";
  if (lng < -30 || (lat < -10 && lng > 110)) return "americas_oceania";
  if (lng >= -20 && lng <= 85 && lat < 35) return "south_asia_me";
  return "southeast_asia";
}

const SERPAPI_DURATIONS = ["1", "2", "3"] as const; // 1=weekend(3-4d), 2=1 week(5-8d), 3=2 weeks(9d+)

async function fetchSerpApiBucket(
  origin: OriginCode,
  apiKey: string,
  travelDuration: (typeof SERPAPI_DURATIONS)[number]
): Promise<SerpExploreDestination[]> {
  try {
    const url = new URL("https://serpapi.com/search.json");
    url.searchParams.set("engine", "google_travel_explore");
    url.searchParams.set("departure_id", origin);
    url.searchParams.set("currency", "HKD");
    url.searchParams.set("hl", "zh-tw");
    url.searchParams.set("gl", ORIGIN_GL_MAP[origin] ?? "hk");
    url.searchParams.set("type", "1"); // Round trip
    url.searchParams.set("travel_duration", travelDuration);
    url.searchParams.set("api_key", apiKey);

    const res = await fetch(url.toString(), { next: { revalidate: 86400 } });
    if (!res.ok) return [];

    const json = (await res.json()) as {
      destinations?: SerpExploreDestination[];
    };
    return json.destinations ?? [];
  } catch {
    return [];
  }
}

async function fetchFromSerpApi(
  origin: OriginCode,
  apiKey: string
): Promise<RouteDeal[] | null> {
  try {
    const buckets = await Promise.all(
      SERPAPI_DURATIONS.map((dur) => fetchSerpApiBucket(origin, apiKey, dur))
    );
    const rows = buckets.flat();
    if (rows.length === 0) return null;

    const referenceByCode = new Map(
      getDealsForOrigin(origin).map((d) => [d.destination, d])
    );

    const dealByDest = new Map<string, RouteDeal>();

    for (const row of rows) {
      const destCode = row.destination_airport?.code?.toUpperCase();
      if (!destCode || !row.flight_price || !row.start_date || !row.end_date) {
        continue;
      }

      const ref = referenceByCode.get(destCode);
      const airlineCode = (row.airline_code ?? "").toUpperCase();
      const airline = AIRLINES[airlineCode];
      const carrierType = airline?.type ?? "FSC";
      const bagFee20kgHkd = airline?.bagFee20kgHkd ?? 0;
      const stops: 0 | 1 = (row.number_of_stops ?? 0) === 0 ? 0 : 1;
      const days = daysBetween(row.start_date, row.end_date);
      const median90dHkd =
        ref?.median90dHkd ?? Math.round((row.flight_price * 1.28) / 10) * 10;

      const chip: FareDateChip = {
        departDate: row.start_date,
        returnDate: row.end_date,
        days,
        basePriceHkd: Math.round(row.flight_price),
        bagFee20kgHkd,
        airlineCode: airline?.code ?? (airlineCode || "CX"),
        airlineName: row.airline,
        carrierType,
        stops,
        flightMinutes: row.flight_duration ?? ref?.bestFlightMinutes ?? 240,
        isRedEye: false,
        tier: classifyTier(row.flight_price, median90dHkd),
        holidayTag: matchHolidayTag(row.start_date, row.end_date),
        source: "google",
      };

      const existing = dealByDest.get(destCode);
      if (existing) {
        const key = `${chip.departDate}-${chip.returnDate}`;
        const dupIdx = existing.chips.findIndex(
          (c) => `${c.departDate}-${c.returnDate}` === key
        );
        if (dupIdx === -1) {
          existing.chips.push(chip);
        } else if (chip.basePriceHkd < existing.chips[dupIdx].basePriceHkd) {
          existing.chips[dupIdx] = chip;
        }
        existing.chips.sort((a, b) => a.departDate.localeCompare(b.departDate));
        existing.historicLowHkd = Math.min(existing.historicLowHkd, chip.basePriceHkd);
        existing.bestFlightMinutes = Math.min(existing.bestFlightMinutes, chip.flightMinutes);
        existing.hasDirect = existing.hasDirect || stops === 0;
        if (carrierType === "LCC" && !existing.cheapestLccCode) {
          existing.cheapestLccCode = chip.airlineCode;
        }
        if (carrierType === "FSC" && !existing.cheapestFscCode) {
          existing.cheapestFscCode = chip.airlineCode;
        }
        continue;
      }

      const lng = row.gps_coordinates?.longitude ?? ref?.coords[0] ?? 120;
      const lat = row.gps_coordinates?.latitude ?? ref?.coords[1] ?? 25;

      dealByDest.set(destCode, {
        id: `${origin}-${destCode}`,
        origin,
        destination: destCode,
        cityZh: ref?.cityZh ?? row.name ?? destCode,
        cityEn: ref?.cityEn ?? row.name ?? destCode,
        countryZh: ref?.countryZh ?? row.country ?? "",
        countryEn: ref?.countryEn ?? row.country ?? "",
        region: ref?.region ?? inferRegion(row.country ?? "", lat, lng),
        coords: [lng, lat],
        ...(row.thumbnail ? { imageUrl: row.thumbnail } : {}),
        cabin: "economy",
        median90dHkd,
        historicLowHkd: Math.min(
          ref?.historicLowHkd ?? row.flight_price,
          row.flight_price
        ),
        lastWeekLowestHkd: ref?.lastWeekLowestHkd ?? row.flight_price,
        bestFlightMinutes: chip.flightMinutes,
        hasDirect: stops === 0,
        cheapestLccCode: carrierType === "LCC" ? chip.airlineCode : ref?.cheapestLccCode,
        cheapestFscCode: carrierType === "FSC" ? chip.airlineCode : ref?.cheapestFscCode,
        chips: [chip],
        priceHistory: ref?.priceHistory ?? [
          { date: new Date().toISOString().slice(0, 10), priceHkd: chip.basePriceHkd },
        ],
        updatedAt: new Date().toISOString(),
      });
    }

    const liveDeals = Array.from(dealByDest.values());
    return liveDeals.length > 0 ? liveDeals : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// 2. Travelpayouts / Aviasales v3 — Exact Live Dates, Airlines & Stops
// ---------------------------------------------------------------------------
interface TravelpayoutsItem {
  destination: string;
  price: number;
  airline: string;
  departure_at: string;
  return_at: string;
  transfers?: number;
  duration_to?: number;
}

async function fetchTravelpayoutsQuery(
  origin: OriginCode,
  token: string,
  destination?: string,
  limit = 1000
): Promise<TravelpayoutsItem[]> {
  try {
    const destParam = destination ? `&destination=${destination}` : "";
    const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${origin}${destParam}&currency=hkd&sorting=price&direct=false&limit=${limit}&one_way=false&token=${encodeURIComponent(
      token
    )}`;
    const res = await fetch(url, { next: { revalidate: 10800 } });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: TravelpayoutsItem[] };
    return json.data ?? [];
  } catch {
    return [];
  }
}

async function fetchFromTravelpayouts(
  origin: OriginCode,
  token: string
): Promise<RouteDeal[] | null> {
  try {
    const baseDeals = getDealsForOrigin(origin);
    const longHaulCodes = baseDeals
      .filter(
        (d) =>
          d.region === "europe" ||
          d.region === "americas_oceania" ||
          d.region === "south_asia_me"
      )
      .map((d) => d.destination);

    // 1. Broad regional query (up to 1000 fares) + 2. Targeted long-haul queries for Europe, Americas, Oceania, ME & Africa
    const [broadRows, ...longHaulBatches] = await Promise.all([
      fetchTravelpayoutsQuery(origin, token, undefined, 1000),
      ...longHaulCodes.map((dest) => fetchTravelpayoutsQuery(origin, token, dest, 12)),
    ]);

    const rows = [...broadRows, ...longHaulBatches.flat()];
    if (rows.length === 0) return null;

    const byDest = new Map<string, TravelpayoutsItem[]>();
    for (const row of rows) {
      if (!row.destination || !row.price || !row.departure_at || !row.return_at) {
        continue;
      }
      const code = row.destination.toUpperCase();
      const list = byDest.get(code) ?? [];
      list.push(row);
      byDest.set(code, list);
    }

    const liveDeals: RouteDeal[] = [];

    for (const deal of baseDeals) {
      const liveRows = byDest.get(deal.destination);
      if (!liveRows || liveRows.length === 0) continue;

      const chipByKey = new Map<string, FareDateChip>();
      for (const r of liveRows) {
        const departDate = r.departure_at.slice(0, 10);
        const returnDate = r.return_at.slice(0, 10);
        const airlineCode = (r.airline ?? "").toUpperCase();
        const airline = AIRLINES[airlineCode];
        const carrierType = airline?.type ?? "FSC";
        const bagFee20kgHkd = airline?.bagFee20kgHkd ?? 0;
        const stops: 0 | 1 = (r.transfers ?? 0) === 0 ? 0 : 1;

        const chip: FareDateChip = {
          departDate,
          returnDate,
          days: daysBetween(departDate, returnDate),
          basePriceHkd: Math.round(r.price),
          bagFee20kgHkd,
          airlineCode: airline?.code ?? (airlineCode || "CX"),
          carrierType,
          stops,
          flightMinutes: r.duration_to ?? deal.bestFlightMinutes,
          isRedEye: false,
          tier: classifyTier(r.price, deal.median90dHkd),
          holidayTag: matchHolidayTag(departDate, returnDate),
          source: "ota",
        };
        const key = `${departDate}-${returnDate}`;
        const prev = chipByKey.get(key);
        if (!prev || chip.basePriceHkd < prev.basePriceHkd) {
          chipByKey.set(key, chip);
        }
      }

      const chips: FareDateChip[] = Array.from(chipByKey.values()).sort((a, b) =>
        a.departDate.localeCompare(b.departDate)
      );

      if (chips.length === 0) continue;

      const lowest = Math.min(...chips.map((c) => c.basePriceHkd));
      liveDeals.push({
        ...deal,
        historicLowHkd: Math.min(deal.historicLowHkd, lowest),
        bestFlightMinutes: Math.min(...chips.map((c) => c.flightMinutes)),
        hasDirect: chips.some((c) => c.stops === 0),
        chips,
        updatedAt: new Date().toISOString(),
      });
    }

    return liveDeals.length > 0 ? liveDeals : null;
  } catch {
    return null;
  }
}

function mergeSerpAndTravelpayouts(
  serpDeals: RouteDeal[],
  tpDeals: RouteDeal[]
): RouteDeal[] {
  const tpByDest = new Map(tpDeals.map((d) => [d.destination, d]));
  const seenDests = new Set<string>();
  const merged: RouteDeal[] = [];

  for (const sDeal of serpDeals) {
    seenDests.add(sDeal.destination);
    const tpDeal = tpByDest.get(sDeal.destination);
    if (!tpDeal) {
      merged.push(sDeal);
      continue;
    }

    const chipByKey = new Map<string, FareDateChip>();
    for (const c of tpDeal.chips) {
      chipByKey.set(`${c.departDate}-${c.returnDate}`, c);
    }
    // Prefer SerpApi's live fare when exact same date pair exists
    for (const c of sDeal.chips) {
      chipByKey.set(`${c.departDate}-${c.returnDate}`, c);
    }

    const chips = Array.from(chipByKey.values()).sort((a, b) =>
      a.departDate.localeCompare(b.departDate)
    );
    const lowest = Math.min(...chips.map((c) => c.basePriceHkd));
    const lccChip = chips.find((c) => c.carrierType === "LCC");
    const fscChip = chips.find((c) => c.carrierType === "FSC");

    merged.push({
      ...sDeal,
      historicLowHkd: Math.min(sDeal.historicLowHkd, tpDeal.historicLowHkd, lowest),
      hasDirect: chips.some((c) => c.stops === 0),
      bestFlightMinutes: Math.min(...chips.map((c) => c.flightMinutes)),
      cheapestLccCode: sDeal.cheapestLccCode ?? lccChip?.airlineCode ?? tpDeal.cheapestLccCode,
      cheapestFscCode: sDeal.cheapestFscCode ?? fscChip?.airlineCode ?? tpDeal.cheapestFscCode,
      priceHistory:
        sDeal.priceHistory.length >= 2 ? sDeal.priceHistory : tpDeal.priceHistory,
      chips,
    });
  }

  for (const tpDeal of tpDeals) {
    if (!seenDests.has(tpDeal.destination)) {
      merged.push(tpDeal);
    }
  }

  return merged;
}

// ---------------------------------------------------------------------------
// Unified Provider Entrypoint (Fresh Daily Snapshot > Hybrid > SerpApi > Travelpayouts > Demo)
// ---------------------------------------------------------------------------
export async function fetchDealsWithFallback(
  origin: OriginCode
): Promise<DealsFetchResult> {
  const snapshot = readFreshSnapshot(origin);
  if (snapshot) {
    return snapshot;
  }

  const serpKey = process.env.SERPAPI_KEY;
  const tpToken = process.env.TRAVELPAYOUTS_TOKEN;

  const [serpDeals, tpDeals] = await Promise.all([
    serpKey ? fetchFromSerpApi(origin, serpKey) : Promise.resolve(null),
    tpToken ? fetchFromTravelpayouts(origin, tpToken) : Promise.resolve(null),
  ]);

  if (serpDeals && tpDeals) {
    return {
      origin,
      source: "hybrid",
      fetchedAt: new Date().toISOString(),
      deals: mergeSerpAndTravelpayouts(serpDeals, tpDeals),
    };
  }

  if (serpDeals) {
    return {
      origin,
      source: "serpapi",
      fetchedAt: new Date().toISOString(),
      deals: serpDeals,
    };
  }

  if (tpDeals) {
    return {
      origin,
      source: "travelpayouts",
      fetchedAt: new Date().toISOString(),
      deals: tpDeals,
    };
  }

  return {
    origin,
    source: "demo",
    fetchedAt: new Date().toISOString(),
    deals: getDealsForOrigin(origin),
  };
}
