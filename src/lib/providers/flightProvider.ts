import { getDealsForOrigin } from "@/data/deals";
import type { OriginCode, RouteDeal } from "@/types/flight";

export type DataSourceMode = "travelpayouts" | "amadeus" | "snapshot";

export interface DealsFetchResult {
  origin: OriginCode;
  source: DataSourceMode;
  fetchedAt: string;
  deals: RouteDeal[];
}

interface TravelpayoutsItem {
  destination: string;
  price: number;
  airline: string;
  departure_at: string;
  return_at: string;
  transfers?: number;
}

/**
 * Fetches live cached prices from Travelpayouts / Aviasales v3 API when TRAVELPAYOUTS_TOKEN is set,
 * overlaying fresh prices onto our curated route metadata & 90-day baselines.
 */
async function fetchFromTravelpayouts(
  origin: OriginCode,
  token: string
): Promise<RouteDeal[] | null> {
  try {
    const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${origin}&currency=hkd&sorting=price&direct=false&limit=100&one_way=false&token=${encodeURIComponent(
      token
    )}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: TravelpayoutsItem[] };
    if (!json.data || json.data.length === 0) return null;

    const byDest = new Map<string, TravelpayoutsItem[]>();
    for (const row of json.data) {
      const list = byDest.get(row.destination) ?? [];
      list.push(row);
      byDest.set(row.destination, list);
    }

    const baseDeals = getDealsForOrigin(origin);
    return baseDeals.map((deal) => {
      const liveRows = byDest.get(deal.destination);
      if (!liveRows || liveRows.length === 0) return deal;

      const updatedChips = deal.chips.map((chip, idx) => {
        const live = liveRows[idx % liveRows.length];
        if (!live || !live.price) return chip;
        return {
          ...chip,
          basePriceHkd: Math.round(live.price),
          stops: (live.transfers ?? 0) === 0 ? (0 as const) : (1 as const),
        };
      });

      return {
        ...deal,
        chips: updatedChips,
        updatedAt: new Date().toISOString(),
      };
    });
  } catch {
    return null;
  }
}

/**
 * Pluggable flight data provider with automatic graceful fallback to the pre-computed snapshot.
 */
export async function fetchDealsWithFallback(
  origin: OriginCode
): Promise<DealsFetchResult> {
  const tpToken = process.env.TRAVELPAYOUTS_TOKEN;
  if (tpToken) {
    const liveDeals = await fetchFromTravelpayouts(origin, tpToken);
    if (liveDeals) {
      return {
        origin,
        source: "travelpayouts",
        fetchedAt: new Date().toISOString(),
        deals: liveDeals,
      };
    }
  }

  return {
    origin,
    source: "snapshot",
    fetchedAt: new Date().toISOString(),
    deals: getDealsForOrigin(origin),
  };
}
