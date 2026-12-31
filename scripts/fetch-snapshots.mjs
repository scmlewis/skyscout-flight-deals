#!/usr/bin/env node
/**
 * Daily Snapshot Fetcher for SkyScout (HKG + SZX)
 *
 * Combines:
 *  1. SerpApi google_travel_explore (3 calls/day rotating sweep, ~90/mo hard cap)
 *  2. Travelpayouts v3 prices_for_dates (broad 1000 + targeted long-haul) -> FREE
 *  3. Travelpayouts v1 prices/calendar across next 5 months for curated global routes -> FREE
 *
 * Writes:
 *  - src/data/snapshots/HKG.json
 *  - src/data/snapshots/SZX.json
 *  - src/data/snapshots/history.json (accumulates real 90-day daily price history per route)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SNAPSHOT_DIR = path.join(ROOT, "src", "data", "snapshots");

// Load .env.local if present (for local runs)
const envLocalPath = path.join(ROOT, ".env.local");
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const SERPAPI_KEY = process.env.SERPAPI_KEY || "";
const TRAVELPAYOUTS_TOKEN = process.env.TRAVELPAYOUTS_TOKEN || "";
const HUBS = ["HKG", "SZX"];
// Quota-safe defaults: <= 3 SerpApi calls/day (~90/mo), fitting comfortably inside the 100/mo free tier
const SERPAPI_MONTHLY_BUDGET = Number(process.env.SERPAPI_MONTHLY_BUDGET || "90");
const GOOGLE_CHIP_CARRY_DAYS = 5; // Keep valid Google Flights chips for up to 5 days as months rotate

function getUpcomingMonthNumbers(count = 5) {
  const now = new Date();
  const months = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    months.push(String(d.getUTCMonth() + 1)); // SerpApi google_travel_explore uses 1..12
  }
  return months;
}

function getDayOfYear() {
  const now = new Date();
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  return Math.floor((Date.now() - start) / 86400000);
}

function getMinDepartIso(leadDays = 2) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + leadDays);
  return d.toISOString().slice(0, 10);
}

const LCC_BAG_FEES = {
  UO: 580, HB: 520, MM: 560, TR: 540, AK: 480, "7C": 520, VJ: 460, "5J": 450,
  IT: 520, FD: 480, SL: 460, OD: 480, TW: 520, LJ: 500, BX: 500, ZE: 500,
  GK: 560, JQ: 580, "9C": 450,
};

const HOLIDAYS = [
  { id: "christmas", startDate: "2026-12-23", endDate: "2027-01-03" },
  { id: "cny", startDate: "2027-02-05", endDate: "2027-02-15" },
  { id: "easter", startDate: "2027-03-25", endDate: "2027-04-06" },
  { id: "labour_day", startDate: "2027-04-30", endDate: "2027-05-16" },
  { id: "dragon_boat", startDate: "2027-06-08", endDate: "2027-06-14" },
];

// Curated global destination metadata (covers Asia, Europe, Americas, Oceania, Middle East & Africa)
const DEST_META = {
  // Japan
  NRT: { cityZh: "東京 成田", cityEn: "Tokyo Narita", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [140.39, 35.77], medianHkd: 2150, mins: 255 },
  HND: { cityZh: "東京 羽田", cityEn: "Tokyo Haneda", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [139.78, 35.55], medianHkd: 2450, mins: 250 },
  KIX: { cityZh: "大阪 關西", cityEn: "Osaka Kansai", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [135.24, 34.43], medianHkd: 2040, mins: 230 },
  FUK: { cityZh: "福岡", cityEn: "Fukuoka", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [130.45, 33.59], medianHkd: 1850, mins: 205 },
  CTS: { cityZh: "札幌 新千歲", cityEn: "Sapporo", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [141.69, 42.78], medianHkd: 3250, mins: 300 },
  OKA: { cityZh: "沖繩 那霸", cityEn: "Okinawa", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [127.65, 26.20], medianHkd: 1580, mins: 155 },
  NGO: { cityZh: "名古屋", cityEn: "Nagoya", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [136.81, 34.86], medianHkd: 1980, mins: 235 },
  TAK: { cityZh: "高松", cityEn: "Takamatsu", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [134.02, 34.21], medianHkd: 1740, mins: 215 },
  SDJ: { cityZh: "仙台", cityEn: "Sendai", countryZh: "日本", countryEn: "Japan", region: "japan", coords: [140.92, 38.14], medianHkd: 2380, mins: 270 },
  // Southeast Asia
  DAD: { cityZh: "峴港", cityEn: "Da Nang", countryZh: "越南", countryEn: "Vietnam", region: "southeast_asia", coords: [108.20, 16.04], medianHkd: 1380, mins: 115 },
  SGN: { cityZh: "胡志明市", cityEn: "Ho Chi Minh City", countryZh: "越南", countryEn: "Vietnam", region: "southeast_asia", coords: [106.65, 10.82], medianHkd: 1550, mins: 165 },
  HAN: { cityZh: "河內", cityEn: "Hanoi", countryZh: "越南", countryEn: "Vietnam", region: "southeast_asia", coords: [105.81, 21.22], medianHkd: 1480, mins: 120 },
  BKK: { cityZh: "曼谷", cityEn: "Bangkok", countryZh: "泰國", countryEn: "Thailand", region: "southeast_asia", coords: [100.75, 13.69], medianHkd: 1620, mins: 175 },
  CNX: { cityZh: "清邁", cityEn: "Chiang Mai", countryZh: "泰國", countryEn: "Thailand", region: "southeast_asia", coords: [98.96, 18.77], medianHkd: 1720, mins: 185 },
  HKT: { cityZh: "布吉", cityEn: "Phuket", countryZh: "泰國", countryEn: "Thailand", region: "southeast_asia", coords: [98.31, 8.11], medianHkd: 1890, mins: 210 },
  SIN: { cityZh: "新加坡", cityEn: "Singapore", countryZh: "新加坡", countryEn: "Singapore", region: "southeast_asia", coords: [103.99, 1.36], medianHkd: 1960, mins: 240 },
  KUL: { cityZh: "吉隆坡", cityEn: "Kuala Lumpur", countryZh: "馬來西亞", countryEn: "Malaysia", region: "southeast_asia", coords: [101.70, 2.75], medianHkd: 1590, mins: 240 },
  PEN: { cityZh: "檳城", cityEn: "Penang", countryZh: "馬來西亞", countryEn: "Malaysia", region: "southeast_asia", coords: [100.28, 5.30], medianHkd: 1760, mins: 235 },
  DPS: { cityZh: "峇里島", cityEn: "Bali", countryZh: "印尼", countryEn: "Indonesia", region: "southeast_asia", coords: [115.17, -8.75], medianHkd: 2740, mins: 300 },
  MNL: { cityZh: "馬尼拉", cityEn: "Manila", countryZh: "菲律賓", countryEn: "Philippines", region: "southeast_asia", coords: [121.02, 14.51], medianHkd: 1280, mins: 140 },
  CEB: { cityZh: "宿霧", cityEn: "Cebu", countryZh: "菲律賓", countryEn: "Philippines", region: "southeast_asia", coords: [123.98, 10.31], medianHkd: 1450, mins: 170 },
  // Northeast Asia
  TPE: { cityZh: "台北 桃園", cityEn: "Taipei", countryZh: "台灣", countryEn: "Taiwan", region: "northeast_asia", coords: [121.23, 25.08], medianHkd: 1380, mins: 110 },
  KHH: { cityZh: "高雄", cityEn: "Kaohsiung", countryZh: "台灣", countryEn: "Taiwan", region: "northeast_asia", coords: [120.35, 22.58], medianHkd: 1340, mins: 95 },
  ICN: { cityZh: "首爾 仁川", cityEn: "Seoul", countryZh: "韓國", countryEn: "South Korea", region: "northeast_asia", coords: [126.44, 37.46], medianHkd: 1920, mins: 220 },
  PUS: { cityZh: "釜山", cityEn: "Busan", countryZh: "韓國", countryEn: "South Korea", region: "northeast_asia", coords: [128.94, 35.18], medianHkd: 1790, mins: 210 },
  CJU: { cityZh: "濟州", cityEn: "Jeju", countryZh: "韓國", countryEn: "South Korea", region: "northeast_asia", coords: [126.49, 33.51], medianHkd: 1720, mins: 195 },
  // Europe
  LHR: { cityZh: "倫敦 希斯路", cityEn: "London Heathrow", countryZh: "英國", countryEn: "United Kingdom", region: "europe", coords: [-0.45, 51.47], medianHkd: 6450, mins: 810 },
  MAN: { cityZh: "曼徹斯特", cityEn: "Manchester", countryZh: "英國", countryEn: "United Kingdom", region: "europe", coords: [-2.27, 53.35], medianHkd: 6350, mins: 825 },
  CDG: { cityZh: "巴黎 戴高樂", cityEn: "Paris", countryZh: "法國", countryEn: "France", region: "europe", coords: [2.55, 49.01], medianHkd: 6180, mins: 800 },
  FCO: { cityZh: "羅馬", cityEn: "Rome", countryZh: "意大利", countryEn: "Italy", region: "europe", coords: [12.24, 41.80], medianHkd: 5680, mins: 780 },
  MXP: { cityZh: "米蘭", cityEn: "Milan", countryZh: "意大利", countryEn: "Italy", region: "europe", coords: [8.72, 45.63], medianHkd: 5750, mins: 780 },
  AMS: { cityZh: "阿姆斯特丹", cityEn: "Amsterdam", countryZh: "荷蘭", countryEn: "Netherlands", region: "europe", coords: [4.76, 52.31], medianHkd: 5980, mins: 785 },
  FRA: { cityZh: "法蘭克福", cityEn: "Frankfurt", countryZh: "德國", countryEn: "Germany", region: "europe", coords: [8.56, 50.03], medianHkd: 5890, mins: 770 },
  HEL: { cityZh: "赫爾辛基", cityEn: "Helsinki", countryZh: "芬蘭", countryEn: "Finland", region: "europe", coords: [24.96, 60.32], medianHkd: 5750, mins: 740 },
  BCN: { cityZh: "巴塞隆拿", cityEn: "Barcelona", countryZh: "西班牙", countryEn: "Spain", region: "europe", coords: [2.08, 41.30], medianHkd: 6120, mins: 840 },
  MAD: { cityZh: "馬德里", cityEn: "Madrid", countryZh: "西班牙", countryEn: "Spain", region: "europe", coords: [-3.57, 40.47], medianHkd: 6150, mins: 850 },
  ZRH: { cityZh: "蘇黎世", cityEn: "Zurich", countryZh: "瑞士", countryEn: "Switzerland", region: "europe", coords: [8.55, 47.46], medianHkd: 6280, mins: 780 },
  IST: { cityZh: "伊斯坦堡", cityEn: "Istanbul", countryZh: "土耳其", countryEn: "Turkey", region: "europe", coords: [28.75, 41.27], medianHkd: 5820, mins: 710 },
  // Americas & Oceania
  SYD: { cityZh: "悉尼", cityEn: "Sydney", countryZh: "澳洲", countryEn: "Australia", region: "americas_oceania", coords: [151.18, -33.95], medianHkd: 5240, mins: 555 },
  MEL: { cityZh: "墨爾本", cityEn: "Melbourne", countryZh: "澳洲", countryEn: "Australia", region: "americas_oceania", coords: [144.84, -37.67], medianHkd: 5120, mins: 560 },
  BNE: { cityZh: "布里斯本", cityEn: "Brisbane", countryZh: "澳洲", countryEn: "Australia", region: "americas_oceania", coords: [153.12, -27.38], medianHkd: 5280, mins: 530 },
  AKL: { cityZh: "奧克蘭", cityEn: "Auckland", countryZh: "紐西蘭", countryEn: "New Zealand", region: "americas_oceania", coords: [174.79, -37.01], medianHkd: 6250, mins: 660 },
  YVR: { cityZh: "溫哥華", cityEn: "Vancouver", countryZh: "加拿大", countryEn: "Canada", region: "americas_oceania", coords: [-123.18, 49.19], medianHkd: 7650, mins: 705 },
  YYZ: { cityZh: "多倫多", cityEn: "Toronto", countryZh: "加拿大", countryEn: "Canada", region: "americas_oceania", coords: [-79.63, 43.68], medianHkd: 9450, mins: 910 },
  SFO: { cityZh: "三藩市", cityEn: "San Francisco", countryZh: "美國", countryEn: "United States", region: "americas_oceania", coords: [-122.38, 37.62], medianHkd: 7420, mins: 745 },
  LAX: { cityZh: "洛杉磯", cityEn: "Los Angeles", countryZh: "美國", countryEn: "United States", region: "americas_oceania", coords: [-118.41, 33.94], medianHkd: 7380, mins: 775 },
  JFK: { cityZh: "紐約", cityEn: "New York", countryZh: "美國", countryEn: "United States", region: "americas_oceania", coords: [-73.78, 40.64], medianHkd: 9280, mins: 940 },
  // Middle East, Africa & South Asia
  DXB: { cityZh: "杜拜", cityEn: "Dubai", countryZh: "阿聯酋", countryEn: "UAE", region: "south_asia_me", coords: [55.36, 25.25], medianHkd: 4780, mins: 515 },
  DOH: { cityZh: "多哈", cityEn: "Doha", countryZh: "卡塔爾", countryEn: "Qatar", region: "south_asia_me", coords: [51.61, 25.27], medianHkd: 4890, mins: 525 },
  MLE: { cityZh: "馬爾代夫", cityEn: "Maldives", countryZh: "馬爾代夫", countryEn: "Maldives", region: "south_asia_me", coords: [73.53, 4.19], medianHkd: 4460, mins: 405 },
  DEL: { cityZh: "新德里", cityEn: "New Delhi", countryZh: "印度", countryEn: "India", region: "south_asia_me", coords: [77.10, 28.56], medianHkd: 3650, mins: 340 },
  CAI: { cityZh: "開羅", cityEn: "Cairo", countryZh: "埃及", countryEn: "Egypt", region: "south_asia_me", coords: [31.41, 30.12], medianHkd: 6450, mins: 740 },
  JNB: { cityZh: "約翰內斯堡", cityEn: "Johannesburg", countryZh: "南非", countryEn: "South Africa", region: "south_asia_me", coords: [28.24, -26.14], medianHkd: 7620, mins: 790 },
  CPT: { cityZh: "開普敦", cityEn: "Cape Town", countryZh: "南非", countryEn: "South Africa", region: "south_asia_me", coords: [18.60, -33.97], medianHkd: 8150, mins: 890 },
  CMN: { cityZh: "卡薩布蘭卡", cityEn: "Casablanca", countryZh: "摩洛哥", countryEn: "Morocco", region: "south_asia_me", coords: [-7.59, 33.37], medianHkd: 7480, mins: 940 },
};

function daysBetween(startIso, endIso) {
  const s = new Date(`${startIso}T00:00:00Z`).getTime();
  const e = new Date(`${endIso}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((e - s) / 86400000));
}

function matchHolidayTag(departDate, returnDate) {
  for (const h of HOLIDAYS) {
    if (departDate <= h.endDate && returnDate >= h.startDate) return h.id;
  }
  return undefined;
}

function classifyTier(priceHkd, medianHkd) {
  const discount = (medianHkd - priceHkd) / Math.max(1, medianHkd);
  if (discount >= 0.34) return "steal";
  if (discount >= 0.22) return "great";
  if (discount >= 0.12) return "good";
  return "standard";
}

function inferRegion(country, lat, lng) {
  const c = (country || "").trim().toLowerCase();
  if (c === "japan" || c === "日本") return "japan";
  if (["taiwan", "台灣", "臺灣", "south korea", "korea", "韓國", "南韓", "china", "中國", "hong kong", "macau"].includes(c)) {
    return "northeast_asia";
  }
  if (lat >= 34 && lng >= -15 && lng <= 45) return "europe";
  if (lng < -30 || (lat < -10 && lng > 110)) return "americas_oceania";
  if (lng >= -20 && lng <= 85 && lat < 35) return "south_asia_me";
  return "southeast_asia";
}

function getUpcomingMonths(count = 5) {
  const now = new Date();
  const months = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

async function runPool(items, concurrency, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

/**
 * Rotating quota-safe SerpApi sweep:
 * - HKG: 2 calls/day (1 general 1-week explore + 1 rotating upcoming month across 5 months)
 * - SZX: 1 call/day (rotating upcoming month across 5 months)
 * Total: 3 calls/day (~90/mo) with hard SERPAPI_MONTHLY_BUDGET guardrail.
 */
async function fetchSerpApi(origin, budgetState) {
  if (!SERPAPI_KEY) return [];
  const monthNumbers = getUpcomingMonthNumbers(5);
  const dayIdx = getDayOfYear();
  const rotatingMonth = monthNumbers[dayIdx % monthNumbers.length];
  const rotatingDuration = ["1", "2", "3"][dayIdx % 3];

  const queries =
    origin === "HKG"
      ? [
          { dur: rotatingDuration, month: null },
          { dur: "2", month: rotatingMonth },
        ]
      : [{ dur: "2", month: rotatingMonth }];

  const rows = [];
  for (const { dur, month } of queries) {
    if (budgetState.used >= SERPAPI_MONTHLY_BUDGET) {
      console.log(
        `  [serpapi] Monthly budget reached (${budgetState.used}/${SERPAPI_MONTHLY_BUDGET}). Skipping ${origin} dur=${dur} month=${month ?? "any"}.`
      );
      break;
    }
    try {
      const url = new URL("https://serpapi.com/search.json");
      url.searchParams.set("engine", "google_travel_explore");
      url.searchParams.set("departure_id", origin);
      url.searchParams.set("currency", "HKD");
      url.searchParams.set("hl", "zh-tw");
      url.searchParams.set("gl", "hk");
      url.searchParams.set("type", "1");
      url.searchParams.set("travel_duration", dur);
      if (month) url.searchParams.set("month", month);
      url.searchParams.set("api_key", SERPAPI_KEY);
      const res = await fetch(url);
      budgetState.used += 1;
      if (!res.ok) {
        console.warn(`[serpapi] ${origin} HTTP ${res.status}`);
        continue;
      }
      const json = await res.json();
      if (Array.isArray(json.destinations)) rows.push(...json.destinations);
    } catch (err) {
      console.warn(`[serpapi] ${origin} dur=${dur} month=${month ?? "any"} failed:`, err.message);
    }
  }
  return rows;
}

async function fetchTravelpayoutsForOrigin(origin) {
  if (!TRAVELPAYOUTS_TOKEN) return [];
  const rows = [];

  // 1. Broad 1000-row query
  try {
    const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${origin}&currency=hkd&sorting=price&direct=false&limit=1000&one_way=false&token=${encodeURIComponent(TRAVELPAYOUTS_TOKEN)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) rows.push(...json.data);
    }
  } catch (err) {
    console.warn(`[tp-broad] ${origin} failed:`, err.message);
  }

  // 2. Targeted per-destination v3 prices_for_dates (up to 30 dates per destination!)
  const destCodes = Object.keys(DEST_META);
  const perDestResults = await runPool(destCodes, 8, async (dest) => {
    try {
      const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${origin}&destination=${dest}&currency=hkd&sorting=price&direct=false&limit=30&one_way=false&token=${encodeURIComponent(TRAVELPAYOUTS_TOKEN)}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.data) ? json.data : [];
    } catch {
      return [];
    }
  });
  for (const batch of perDestResults) rows.push(...batch);

  // 3. Monthly calendar sweep (v1/prices/calendar) for top long-haul & popular hubs across 5 months
  const months = getUpcomingMonths(5);
  const calendarTasks = [];
  for (const dest of destCodes) {
    for (const ym of months) {
      calendarTasks.push({ dest, ym });
    }
  }

  const calResults = await runPool(calendarTasks, 10, async ({ dest, ym }) => {
    try {
      const url = `https://api.travelpayouts.com/v1/prices/calendar?origin=${origin}&destination=${dest}&depart_date=${ym}&calendar_type=departure_date&currency=hkd&token=${encodeURIComponent(TRAVELPAYOUTS_TOKEN)}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      if (!json.data || typeof json.data !== "object") return [];
      return Object.values(json.data).map((item) => ({
        destination: item.destination || dest,
        price: item.price,
        airline: item.airline,
        departure_at: item.departure_at,
        return_at: item.return_at,
        transfers: item.transfers ?? 0,
      }));
    } catch {
      return [];
    }
  });
  for (const batch of calResults) rows.push(...batch);

  return rows;
}

function makeChip({ departDate, returnDate, price, airlineCode, airlineName, stops, flightMinutes, medianHkd, source, seenAt }) {
  const code = (airlineCode || "CX").toUpperCase();
  const bagFee20kgHkd = LCC_BAG_FEES[code] ?? 0;
  const carrierType = bagFee20kgHkd > 0 ? "LCC" : "FSC";
  return {
    departDate,
    returnDate,
    days: daysBetween(departDate, returnDate),
    basePriceHkd: Math.round(price),
    bagFee20kgHkd,
    airlineCode: code,
    ...(airlineName ? { airlineName } : {}),
    carrierType,
    stops: stops === 0 ? 0 : 1,
    flightMinutes,
    isRedEye: false,
    tier: classifyTier(price, medianHkd),
    holidayTag: matchHolidayTag(departDate, returnDate),
    ...(source ? { source } : {}),
    ...(seenAt ? { seenAt } : {}),
  };
}

function computeMedian(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

async function main() {
  if (!SERPAPI_KEY && !TRAVELPAYOUTS_TOKEN) {
    console.error("Neither SERPAPI_KEY nor TRAVELPAYOUTS_TOKEN is set. Aborting snapshot fetch.");
    process.exit(1);
  }

  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  const historyPath = path.join(SNAPSHOT_DIR, "history.json");
  let history = {};
  if (fs.existsSync(historyPath)) {
    try {
      history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
    } catch {
      history = {};
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthKey = todayIso.slice(0, 7); // YYYY-MM
  const minDepartIso = getMinDepartIso(2); // Exclude departed / <48h imminent spike fares
  const fetchedAt = new Date().toISOString();

  // Track monthly SerpApi usage inside history.json under _serpapiUsage
  if (!history._serpapiUsage || typeof history._serpapiUsage !== "object") {
    history._serpapiUsage = {};
  }
  const budgetState = {
    used: Number(history._serpapiUsage[currentMonthKey] || 0),
  };
  console.log(
    `SerpApi monthly usage (${currentMonthKey}): ${budgetState.used}/${SERPAPI_MONTHLY_BUDGET}`
  );

  for (const origin of HUBS) {
    console.log(`\nFetching ${origin}...`);
    const [serpRows, tpRows] = await Promise.all([
      fetchSerpApi(origin, budgetState),
      fetchTravelpayoutsForOrigin(origin),
    ]);
    console.log(`  SerpApi rows: ${serpRows.length} | Travelpayouts rows: ${tpRows.length}`);

    const dealMap = new Map();

    // Helper: load previously cached Google Flights chips whose individual seenAt is <= GOOGLE_CHIP_CARRY_DAYS old
    const prevSnapshotPath = path.join(SNAPSHOT_DIR, `${origin}.json`);
    const prevGoogleChipsByDest = new Map();
    if (fs.existsSync(prevSnapshotPath)) {
      try {
        const prevSnap = JSON.parse(fs.readFileSync(prevSnapshotPath, "utf8"));
        const fallbackSeenAt = String(prevSnap.fetchedAt || "").slice(0, 10) || todayIso;
        if (Array.isArray(prevSnap.deals)) {
          for (const d of prevSnap.deals) {
            const gChips = (d.chips || [])
              .filter((c) => {
                if (c.source !== "google" || c.departDate < minDepartIso) return false;
                const chipSeenIso = c.seenAt || fallbackSeenAt;
                const chipAgeDays =
                  (Date.now() - new Date(`${chipSeenIso}T00:00:00Z`).getTime()) / 86400000;
                return Number.isFinite(chipAgeDays) && chipAgeDays <= GOOGLE_CHIP_CARRY_DAYS;
              })
              .map((c) => (c.seenAt ? c : { ...c, seenAt: fallbackSeenAt }));
            if (gChips.length > 0) {
              prevGoogleChipsByDest.set(d.destination, {
                chips: gChips,
                imageUrl: d.imageUrl,
                meta: {
                  cityZh: d.cityZh,
                  cityEn: d.cityEn,
                  countryZh: d.countryZh,
                  countryEn: d.countryEn,
                  region: d.region,
                  coords: d.coords,
                  medianHkd: d.median90dHkd,
                  mins: d.bestFlightMinutes,
                },
              });
            }
          }
        }
      } catch {
        // ignore corrupt prior snapshot
      }
    }

    const upsertChip = (destCode, meta, chip, imageUrl) => {
      let deal = dealMap.get(destCode);
      if (!deal) {
        deal = {
          id: `${origin}-${destCode}`,
          origin,
          destination: destCode,
          cityZh: meta.cityZh,
          cityEn: meta.cityEn,
          countryZh: meta.countryZh,
          countryEn: meta.countryEn,
          region: meta.region,
          coords: meta.coords,
          ...(imageUrl ? { imageUrl } : {}),
          cabin: "economy",
          median90dHkd: meta.medianHkd,
          historicLowHkd: chip.basePriceHkd,
          lastWeekLowestHkd: chip.basePriceHkd,
          bestFlightMinutes: chip.flightMinutes,
          hasDirect: chip.stops === 0,
          cheapestLccCode: undefined,
          cheapestFscCode: undefined,
          _chipMap: new Map(),
          priceHistory: [],
          updatedAt: fetchedAt,
        };
        dealMap.set(destCode, deal);
      }
      const key = `${chip.departDate}-${chip.returnDate}`;
      const existing = deal._chipMap.get(key);
      if (!existing || chip.basePriceHkd < existing.basePriceHkd) {
        deal._chipMap.set(key, chip);
      }
    };

    // 1. Ingest Travelpayouts rows (only for destinations in DEST_META so we have clean coordinates/names)
    for (const r of tpRows) {
      const destCode = (r.destination || "").toUpperCase();
      const meta = DEST_META[destCode];
      if (!meta || !r.price || !r.departure_at || !r.return_at) continue;
      const departDate = String(r.departure_at).slice(0, 10);
      const returnDate = String(r.return_at).slice(0, 10);
      if (departDate < minDepartIso || returnDate <= departDate) continue;

      const chip = makeChip({
        departDate,
        returnDate,
        price: r.price,
        airlineCode: r.airline,
        stops: r.transfers ?? 0,
        flightMinutes: r.duration_to || meta.mins,
        medianHkd: meta.medianHkd,
        source: "ota",
      });
      upsertChip(destCode, meta, chip);
    }

    // 1.5. Carry forward recent Google Flights chips (up to 5 days old) so rotating monthly sweeps keep full multi-month Google coverage
    for (const [destCode, prevEntry] of prevGoogleChipsByDest.entries()) {
      for (const chip of prevEntry.chips) {
        upsertChip(destCode, prevEntry.meta, chip, prevEntry.imageUrl);
        const deal = dealMap.get(destCode);
        if (prevEntry.imageUrl && !deal.imageUrl) {
          deal.imageUrl = prevEntry.imageUrl;
        }
        deal._chipMap.set(`${chip.departDate}-${chip.returnDate}`, chip);
      }
    }

    // 2. Ingest SerpApi rows (overrides same-date Travelpayouts with exact Google Flights price + discovers new cities)
    for (const row of serpRows) {
      const destCode = (row.destination_airport?.code || "").toUpperCase();
      if (!destCode || !row.flight_price || !row.start_date || !row.end_date) continue;
      if (row.start_date < minDepartIso || row.end_date <= row.start_date) continue;

      const lng = row.gps_coordinates?.longitude ?? DEST_META[destCode]?.coords[0] ?? 120;
      const lat = row.gps_coordinates?.latitude ?? DEST_META[destCode]?.coords[1] ?? 25;
      const meta = DEST_META[destCode] ?? {
        cityZh: row.name || destCode,
        cityEn: row.name || destCode,
        countryZh: row.country || "",
        countryEn: row.country || "",
        region: inferRegion(row.country || "", lat, lng),
        coords: [lng, lat],
        medianHkd: Math.round((row.flight_price * 1.28) / 10) * 10,
        mins: row.flight_duration || 240,
      };

      const chip = makeChip({
        departDate: row.start_date,
        returnDate: row.end_date,
        price: row.flight_price,
        airlineCode: row.airline_code,
        airlineName: row.airline,
        stops: row.number_of_stops ?? 0,
        flightMinutes: row.flight_duration || meta.mins,
        medianHkd: meta.medianHkd,
        source: "google",
        seenAt: todayIso,
      });

      upsertChip(destCode, meta, chip, row.thumbnail);
      // Always prefer SerpApi for exact same date pair & capture real Google Travel city photo
      const deal = dealMap.get(destCode);
      if (row.thumbnail && !deal.imageUrl) {
        deal.imageUrl = row.thumbnail;
      }
      deal._chipMap.set(`${chip.departDate}-${chip.returnDate}`, chip);
    }

    // Finalize deals + update 90-day history
    const MAX_CHIPS_PER_ROUTE = 48;
    const deals = [];
    let totalChips = 0;
    let hasAnyGoogleChip = false;
    let hasAnyOtaChip = false;
    for (const deal of dealMap.values()) {
      const rawChips = Array.from(deal._chipMap.values());
      if (rawChips.length === 0) continue;

      // Keep up to 48 chips per route: always keep Google & holiday chips, then cheapest remaining
      let allChips = rawChips;
      if (rawChips.length > MAX_CHIPS_PER_ROUTE) {
        const priority = rawChips.filter((c) => c.source === "google" || Boolean(c.holidayTag));
        const rest = rawChips
          .filter((c) => c.source !== "google" && !c.holidayTag)
          .sort((a, b) => a.basePriceHkd - b.basePriceHkd);
        allChips = [...priority, ...rest].slice(0, MAX_CHIPS_PER_ROUTE);
      }
      allChips.sort((a, b) => a.departDate.localeCompare(b.departDate));

      for (const c of allChips) {
        if (c.source === "google") hasAnyGoogleChip = true;
        else hasAnyOtaChip = true;
      }

      const lowest = Math.min(...allChips.map((c) => c.basePriceHkd));
      const routeId = deal.id;

      // Update accumulating daily history
      const prevHist = Array.isArray(history[routeId]) ? history[routeId] : [];
      const filteredHist = prevHist.filter((p) => p.date !== todayIso);
      filteredHist.push({ date: todayIso, priceHkd: lowest });
      filteredHist.sort((a, b) => a.date.localeCompare(b.date));
      const trimmedHist = filteredHist.slice(-90);
      history[routeId] = trimmedHist;

      const histPrices = trimmedHist.map((p) => p.priceHkd);
      const median90dHkd =
        histPrices.length >= 5 ? computeMedian(histPrices) : deal.median90dHkd;
      const historicLowHkd = Math.min(...histPrices, lowest);
      const weekAgoPoint =
        trimmedHist.length >= 7
          ? trimmedHist[trimmedHist.length - 7]
          : trimmedHist[0];

      const lccChips = allChips
        .filter((c) => c.carrierType === "LCC")
        .sort((a, b) => a.basePriceHkd - b.basePriceHkd);
      const fscChips = allChips
        .filter((c) => c.carrierType === "FSC")
        .sort((a, b) => a.basePriceHkd - b.basePriceHkd);

      // Re-classify chip tiers against finalized median
      const finalChips = allChips.map((c) => ({
        ...c,
        tier: classifyTier(c.basePriceHkd, median90dHkd),
      }));

      totalChips += finalChips.length;
      delete deal._chipMap;

      deals.push({
        ...deal,
        median90dHkd,
        historicLowHkd,
        lastWeekLowestHkd: weekAgoPoint?.priceHkd ?? lowest,
        bestFlightMinutes: Math.min(...finalChips.map((c) => c.flightMinutes)),
        hasDirect: finalChips.some((c) => c.stops === 0),
        cheapestLccCode: lccChips[0]?.airlineCode,
        cheapestFscCode: fscChips[0]?.airlineCode,
        chips: finalChips,
        priceHistory: trimmedHist,
      });
    }

    const source =
      hasAnyGoogleChip && hasAnyOtaChip
        ? "hybrid"
        : hasAnyGoogleChip
          ? "serpapi"
          : "travelpayouts";

    const snapshot = {
      origin,
      source,
      fetchedAt,
      deals,
    };

    if (deals.length === 0) {
      console.warn(`  Skipping ${origin} write because 0 routes were returned.`);
      continue;
    }

    const outPath = path.join(SNAPSHOT_DIR, `${origin}.json`);
    fs.writeFileSync(outPath, JSON.stringify(snapshot), "utf8");
    console.log(`  Wrote ${outPath} (${deals.length} routes, ${totalChips} date chips, source=${source})`);
  }

  history._serpapiUsage[currentMonthKey] = budgetState.used;
  fs.writeFileSync(historyPath, JSON.stringify(history), "utf8");
  console.log(
    `\nUpdated ${historyPath} (${Object.keys(history).length - 1} tracked routes). SerpApi usage (${currentMonthKey}): ${budgetState.used}/${SERPAPI_MONTHLY_BUDGET}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
