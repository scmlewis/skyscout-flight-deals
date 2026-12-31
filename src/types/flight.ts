export type OriginCode = "HKG" | "SZX";

export type RegionKey =
  | "japan"
  | "southeast_asia"
  | "northeast_asia"
  | "europe"
  | "americas_oceania"
  | "south_asia_me";

export type CurrencyCode = "HKD" | "CNY" | "MOP" | "TWD" | "SGD" | "USD" | "JPY";

export type Locale = "zh-HK" | "en";

export type CarrierType = "FSC" | "LCC";

export type CabinClass = "economy" | "premium_economy" | "business";

export type SortOption =
  | "price_asc"
  | "discount_desc"
  | "deal_score_desc"
  | "duration_asc"
  | "soonest";

export type PriceTier = "steal" | "great" | "good" | "standard";

export interface AirlineInfo {
  code: string;
  nameZh: string;
  nameEn: string;
  type: CarrierType;
  bagFee20kgHkd: number; // 0 for FSC where 20-23kg is included
  alliance?: "oneworld" | "Star Alliance" | "SkyTeam" | "Independent";
}

export interface FareDateChip {
  departDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
  days: number;
  basePriceHkd: number; // Bare roundtrip fare in HKD
  bagFee20kgHkd: number; // 0 if included
  airlineCode: string;
  airlineName?: string;
  carrierType: CarrierType;
  stops: 0 | 1;
  flightMinutes: number;
  isRedEye: boolean;
  tier: PriceTier;
  holidayTag?: string; // e.g. "christmas", "cny", "easter", "ching_ming", "labour_day"
  source?: "google" | "ota";
  seenAt?: string; // YYYY-MM-DD when this chip was originally fetched
}

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD
  priceHkd: number;
}

export interface RouteDeal {
  id: string; // e.g. "HKG-NRT"
  origin: OriginCode;
  destination: string; // IATA code
  cityZh: string;
  cityEn: string;
  countryZh: string;
  countryEn: string;
  airportZh?: string;
  airportEn?: string;
  region: RegionKey;
  coords: [number, number]; // [lng, lat]
  imageUrl?: string; // Verified per-city thumbnail from live provider (e.g. SerpApi)
  cabin: CabinClass;
  /** Baseline analytics */
  median90dHkd: number;
  historicLowHkd: number;
  lastWeekLowestHkd: number;
  /** Pre-computed best fare summary (updated dynamically when filters/bag toggle apply) */
  bestFlightMinutes: number;
  hasDirect: boolean;
  /** Cheapest FSC & LCC reference options for drawer comparison */
  cheapestLccCode?: string;
  cheapestFscCode?: string;
  /** Date chips over the next 7 months */
  chips: FareDateChip[];
  /** 14-point 90-day price trend */
  priceHistory: PriceHistoryPoint[];
  updatedAt: string;
}

export interface PublicHolidayPreset {
  id: string;
  labelZh: string;
  labelEn: string;
  tipZh: string;
  tipEn: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  leaveDaysNeeded: number;
  totalDaysOff: number;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  queryString: string;
  createdAt: string;
}

export interface PriceAlertRule {
  id: string;
  origin: OriginCode;
  destination: string;
  cityZh: string;
  cityEn: string;
  targetPriceHkd: number;
  directOnly: boolean;
  includeBag: boolean;
  channel: "telegram" | "email" | "push";
  contact: string;
  createdAt: string;
}
