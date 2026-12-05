import { AIRLINES } from "@/data/airlines";
import { matchHolidayTag } from "@/lib/holidays";
import type {
  FareDateChip,
  OriginCode,
  PriceHistoryPoint,
  PriceTier,
  RegionKey,
  RouteDeal,
} from "@/types/flight";

interface DestinationSeed {
  code: string;
  cityZh: string;
  cityEn: string;
  countryZh: string;
  countryEn: string;
  airportZh?: string;
  airportEn?: string;
  region: RegionKey;
  coords: [number, number];
  baseHkd: number; // typical low roundtrip fare from HKG
  medianHkd: number; // 90-day median from HKG
  flightMinutes: number;
  hasDirectFromHkg: boolean;
  lccCodes: string[];
  fscCodes: string[];
  defaultDurations: number[];
  flashDropFactor?: number; // If set, triggers a genuine steal/flash fare
}

const DESTINATION_SEEDS: DestinationSeed[] = [
  // JAPAN
  {
    code: "NRT", cityZh: "東京 成田", cityEn: "Tokyo Narita", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [140.39, 35.77], baseHkd: 1380, medianHkd: 2150, flightMinutes: 255,
    hasDirectFromHkg: true, lccCodes: ["UO", "HB"], fscCodes: ["CX", "NH", "JL"], defaultDurations: [5, 6, 7, 8],
    flashDropFactor: 0.84,
  },
  {
    code: "KIX", cityZh: "大阪 關西", cityEn: "Osaka Kansai", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [135.24, 34.43], baseHkd: 1290, medianHkd: 2040, flightMinutes: 230,
    hasDirectFromHkg: true, lccCodes: ["UO", "MM", "HB"], fscCodes: ["CX", "HX"], defaultDurations: [4, 5, 6, 7],
    flashDropFactor: 0.86,
  },
  {
    code: "FUK", cityZh: "福岡", cityEn: "Fukuoka", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [130.45, 33.59], baseHkd: 1180, medianHkd: 1850, flightMinutes: 205,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["CX", "HX"], defaultDurations: [4, 5, 6],
  },
  {
    code: "CTS", cityZh: "札幌 新千歲", cityEn: "Sapporo", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [141.69, 42.78], baseHkd: 2180, medianHkd: 3250, flightMinutes: 300,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["CX", "HX"], defaultDurations: [6, 7, 8],
    flashDropFactor: 0.83,
  },
  {
    code: "OKA", cityZh: "沖繩 那霸", cityEn: "Okinawa", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [127.65, 26.20], baseHkd: 980, medianHkd: 1580, flightMinutes: 155,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["HX"], defaultDurations: [4, 5],
  },
  {
    code: "NGO", cityZh: "名古屋", cityEn: "Nagoya", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [136.81, 34.86], baseHkd: 1340, medianHkd: 1980, flightMinutes: 235,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["CX"], defaultDurations: [5, 6, 7],
  },
  {
    code: "TAK", cityZh: "高松", cityEn: "Takamatsu", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [134.02, 34.21], baseHkd: 1120, medianHkd: 1740, flightMinutes: 215,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: [], defaultDurations: [5, 6],
  },
  {
    code: "SDJ", cityZh: "仙台", cityEn: "Sendai", countryZh: "日本", countryEn: "Japan",
    region: "japan", coords: [140.92, 38.14], baseHkd: 1590, medianHkd: 2380, flightMinutes: 270,
    hasDirectFromHkg: true, lccCodes: ["HB", "UO"], fscCodes: ["HX"], defaultDurations: [5, 6, 7],
  },

  // SOUTHEAST ASIA
  {
    code: "DAD", cityZh: "峴港", cityEn: "Da Nang", countryZh: "越南", countryEn: "Vietnam",
    region: "southeast_asia", coords: [108.20, 16.04], baseHkd: 890, medianHkd: 1380, flightMinutes: 115,
    hasDirectFromHkg: true, lccCodes: ["UO", "VJ"], fscCodes: ["HX"], defaultDurations: [4, 5, 7],
    flashDropFactor: 0.85,
  },
  {
    code: "BKK", cityZh: "曼谷", cityEn: "Bangkok", countryZh: "泰國", countryEn: "Thailand",
    region: "southeast_asia", coords: [100.75, 13.69], baseHkd: 1050, medianHkd: 1620, flightMinutes: 175,
    hasDirectFromHkg: true, lccCodes: ["UO", "HB", "AK"], fscCodes: ["CX", "TG", "HX"], defaultDurations: [4, 5, 6],
  },
  {
    code: "CNX", cityZh: "清邁", cityEn: "Chiang Mai", countryZh: "泰國", countryEn: "Thailand",
    region: "southeast_asia", coords: [98.96, 18.77], baseHkd: 1140, medianHkd: 1720, flightMinutes: 185,
    hasDirectFromHkg: true, lccCodes: ["UO", "AK"], fscCodes: ["HX"], defaultDurations: [4, 5, 6],
  },
  {
    code: "HKT", cityZh: "布吉", cityEn: "Phuket", countryZh: "泰國", countryEn: "Thailand",
    region: "southeast_asia", coords: [98.31, 8.11], baseHkd: 1220, medianHkd: 1890, flightMinutes: 210,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["CX", "HX"], defaultDurations: [4, 5, 6],
  },
  {
    code: "SIN", cityZh: "新加坡", cityEn: "Singapore", countryZh: "新加坡", countryEn: "Singapore",
    region: "southeast_asia", coords: [103.99, 1.36], baseHkd: 1320, medianHkd: 1960, flightMinutes: 240,
    hasDirectFromHkg: true, lccCodes: ["TR"], fscCodes: ["SQ", "CX"], defaultDurations: [4, 5],
  },
  {
    code: "KUL", cityZh: "吉隆坡", cityEn: "Kuala Lumpur", countryZh: "馬來西亞", countryEn: "Malaysia",
    region: "southeast_asia", coords: [101.70, 2.75], baseHkd: 1080, medianHkd: 1590, flightMinutes: 240,
    hasDirectFromHkg: true, lccCodes: ["AK"], fscCodes: ["CX"], defaultDurations: [4, 5, 6],
  },
  {
    code: "PEN", cityZh: "檳城", cityEn: "Penang", countryZh: "馬來西亞", countryEn: "Malaysia",
    region: "southeast_asia", coords: [100.28, 5.30], baseHkd: 1190, medianHkd: 1760, flightMinutes: 235,
    hasDirectFromHkg: true, lccCodes: ["UO", "AK"], fscCodes: ["CX"], defaultDurations: [4, 5],
  },
  {
    code: "DPS", cityZh: "峇里島", cityEn: "Bali", countryZh: "印尼", countryEn: "Indonesia",
    region: "southeast_asia", coords: [115.17, -8.75], baseHkd: 1860, medianHkd: 2740, flightMinutes: 300,
    hasDirectFromHkg: true, lccCodes: ["AK"], fscCodes: ["CX", "HX"], defaultDurations: [5, 6, 7],
  },
  {
    code: "MNL", cityZh: "馬尼拉", cityEn: "Manila", countryZh: "菲律賓", countryEn: "Philippines",
    region: "southeast_asia", coords: [121.02, 14.51], baseHkd: 940, medianHkd: 1420, flightMinutes: 140,
    hasDirectFromHkg: true, lccCodes: ["5J", "UO"], fscCodes: ["CX"], defaultDurations: [3, 4, 5],
  },
  {
    code: "PQC", cityZh: "富國島", cityEn: "Phu Quoc", countryZh: "越南", countryEn: "Vietnam",
    region: "southeast_asia", coords: [103.99, 10.17], baseHkd: 1120, medianHkd: 1680, flightMinutes: 175,
    hasDirectFromHkg: true, lccCodes: ["VJ", "UO"], fscCodes: [], defaultDurations: [4, 5, 6],
  },

  // NORTHEAST ASIA (Taiwan & Korea)
  {
    code: "TPE", cityZh: "台北 桃園", cityEn: "Taipei Taoyuan", countryZh: "台灣", countryEn: "Taiwan",
    region: "northeast_asia", coords: [121.23, 25.08], baseHkd: 980, medianHkd: 1480, flightMinutes: 110,
    hasDirectFromHkg: true, lccCodes: ["UO", "HB"], fscCodes: ["CX", "BR", "CI", "HX"], defaultDurations: [3, 4, 5],
  },
  {
    code: "KHH", cityZh: "高雄", cityEn: "Kaohsiung", countryZh: "台灣", countryEn: "Taiwan",
    region: "northeast_asia", coords: [120.35, 22.58], baseHkd: 940, medianHkd: 1410, flightMinutes: 95,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["CX", "CI"], defaultDurations: [3, 4, 5],
  },
  {
    code: "RMQ", cityZh: "台中", cityEn: "Taichung", countryZh: "台灣", countryEn: "Taiwan",
    region: "northeast_asia", coords: [120.62, 24.26], baseHkd: 920, medianHkd: 1390, flightMinutes: 105,
    hasDirectFromHkg: true, lccCodes: ["UO"], fscCodes: ["HX"], defaultDurations: [3, 4, 5],
  },
  {
    code: "ICN", cityZh: "首爾 仁川", cityEn: "Seoul Incheon", countryZh: "韓國", countryEn: "South Korea",
    region: "northeast_asia", coords: [126.44, 37.46], baseHkd: 1240, medianHkd: 1940, flightMinutes: 225,
    hasDirectFromHkg: true, lccCodes: ["UO", "7C", "HB"], fscCodes: ["CX", "KE", "HX"], defaultDurations: [4, 5, 6],
    flashDropFactor: 0.85,
  },
  {
    code: "PUS", cityZh: "釜山", cityEn: "Busan", countryZh: "韓國", countryEn: "South Korea",
    region: "northeast_asia", coords: [128.94, 35.18], baseHkd: 1180, medianHkd: 1810, flightMinutes: 210,
    hasDirectFromHkg: true, lccCodes: ["UO", "7C"], fscCodes: [], defaultDurations: [4, 5, 6],
  },
  {
    code: "CJU", cityZh: "濟州島", cityEn: "Jeju", countryZh: "韓國", countryEn: "South Korea",
    region: "northeast_asia", coords: [126.49, 33.51], baseHkd: 1150, medianHkd: 1750, flightMinutes: 200,
    hasDirectFromHkg: true, lccCodes: ["UO", "7C"], fscCodes: [], defaultDurations: [4, 5],
  },

  // EUROPE
  {
    code: "LHR", cityZh: "倫敦 希斯路", cityEn: "London Heathrow", countryZh: "英國", countryEn: "United Kingdom",
    region: "europe", coords: [-0.45, 51.47], baseHkd: 4680, medianHkd: 6450, flightMinutes: 810,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "BA", "QR", "EK"], defaultDurations: [8, 10, 12, 14],
  },
  {
    code: "FCO", cityZh: "羅馬", cityEn: "Rome", countryZh: "意大利", countryEn: "Italy",
    region: "europe", coords: [12.24, 41.80], baseHkd: 3890, medianHkd: 5620, flightMinutes: 790,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QR", "EK", "LH"], defaultDurations: [8, 10, 12],
    flashDropFactor: 0.81,
  },
  {
    code: "CDG", cityZh: "巴黎", cityEn: "Paris", countryZh: "法國", countryEn: "France",
    region: "europe", coords: [2.55, 49.01], baseHkd: 4490, medianHkd: 6180, flightMinutes: 795,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["AF", "CX", "QR"], defaultDurations: [8, 10, 12],
  },
  {
    code: "AMS", cityZh: "阿姆斯特丹", cityEn: "Amsterdam", countryZh: "荷蘭", countryEn: "Netherlands",
    region: "europe", coords: [4.76, 52.31], baseHkd: 4320, medianHkd: 5980, flightMinutes: 785,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "AY", "QR"], defaultDurations: [8, 10, 12],
  },
  {
    code: "FRA", cityZh: "法蘭克福", cityEn: "Frankfurt", countryZh: "德國", countryEn: "Germany",
    region: "europe", coords: [8.56, 50.03], baseHkd: 4280, medianHkd: 5890, flightMinutes: 770,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["LH", "CX", "EK"], defaultDurations: [8, 10, 12],
  },
  {
    code: "HEL", cityZh: "赫爾辛基", cityEn: "Helsinki", countryZh: "芬蘭", countryEn: "Finland",
    region: "europe", coords: [24.96, 60.32], baseHkd: 4120, medianHkd: 5750, flightMinutes: 740,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["AY"], defaultDurations: [7, 9, 11],
    flashDropFactor: 0.84,
  },
  {
    code: "BCN", cityZh: "巴塞隆拿", cityEn: "Barcelona", countryZh: "西班牙", countryEn: "Spain",
    region: "europe", coords: [2.08, 41.30], baseHkd: 4390, medianHkd: 6120, flightMinutes: 840,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QR", "EK"], defaultDurations: [9, 11, 14],
  },
  {
    code: "IST", cityZh: "伊斯坦堡", cityEn: "Istanbul", countryZh: "土耳其", countryEn: "Turkey",
    region: "europe", coords: [28.75, 41.27], baseHkd: 4180, medianHkd: 5820, flightMinutes: 710,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["TK", "QR", "EK"], defaultDurations: [8, 10, 12],
  },

  // AMERICAS & OCEANIA
  {
    code: "SYD", cityZh: "悉尼", cityEn: "Sydney", countryZh: "澳洲", countryEn: "Australia",
    region: "americas_oceania", coords: [151.18, -33.95], baseHkd: 3680, medianHkd: 5240, flightMinutes: 555,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QF", "SQ"], defaultDurations: [7, 9, 11],
    flashDropFactor: 0.86,
  },
  {
    code: "MEL", cityZh: "墨爾本", cityEn: "Melbourne", countryZh: "澳洲", countryEn: "Australia",
    region: "americas_oceania", coords: [144.84, -37.67], baseHkd: 3540, medianHkd: 5120, flightMinutes: 560,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QF", "SQ"], defaultDurations: [7, 9, 11],
  },
  {
    code: "AKL", cityZh: "奧克蘭", cityEn: "Auckland", countryZh: "紐西蘭", countryEn: "New Zealand",
    region: "americas_oceania", coords: [174.79, -37.01], baseHkd: 4480, medianHkd: 6250, flightMinutes: 660,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QF"], defaultDurations: [9, 11, 14],
  },
  {
    code: "YVR", cityZh: "溫哥華", cityEn: "Vancouver", countryZh: "加拿大", countryEn: "Canada",
    region: "americas_oceania", coords: [-123.18, 49.19], baseHkd: 5490, medianHkd: 7650, flightMinutes: 705,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["AC", "CX", "HX"], defaultDurations: [9, 12, 14],
  },
  {
    code: "YYZ", cityZh: "多倫多", cityEn: "Toronto", countryZh: "加拿大", countryEn: "Canada",
    region: "americas_oceania", coords: [-79.63, 43.68], baseHkd: 6890, medianHkd: 9450, flightMinutes: 910,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "AC", "BR"], defaultDurations: [10, 14],
    flashDropFactor: 0.82,
  },
  {
    code: "SFO", cityZh: "三藩市", cityEn: "San Francisco", countryZh: "美國", countryEn: "United States",
    region: "americas_oceania", coords: [-122.38, 37.62], baseHkd: 5380, medianHkd: 7420, flightMinutes: 745,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["UA", "CX", "BR"], defaultDurations: [8, 10, 12],
  },
  {
    code: "LAX", cityZh: "洛杉磯", cityEn: "Los Angeles", countryZh: "美國", countryEn: "United States",
    region: "americas_oceania", coords: [-118.41, 33.94], baseHkd: 5290, medianHkd: 7380, flightMinutes: 775,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "UA", "BR"], defaultDurations: [8, 10, 14],
  },
  {
    code: "JFK", cityZh: "紐約", cityEn: "New York", countryZh: "美國", countryEn: "United States",
    region: "americas_oceania", coords: [-73.78, 40.64], baseHkd: 6680, medianHkd: 9280, flightMinutes: 940,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "UA", "BR"], defaultDurations: [10, 12, 14],
  },

  // MIDDLE EAST, AFRICA & SOUTH ASIA
  {
    code: "DXB", cityZh: "杜拜", cityEn: "Dubai", countryZh: "阿聯酋", countryEn: "UAE",
    region: "south_asia_me", coords: [55.36, 25.25], baseHkd: 3420, medianHkd: 4780, flightMinutes: 515,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["EK", "CX"], defaultDurations: [5, 6, 7],
  },
  {
    code: "DOH", cityZh: "多哈", cityEn: "Doha", countryZh: "卡塔爾", countryEn: "Qatar",
    region: "south_asia_me", coords: [51.61, 25.27], baseHkd: 3580, medianHkd: 4890, flightMinutes: 525,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["QR"], defaultDurations: [5, 6, 7],
  },
  {
    code: "MLE", cityZh: "馬爾代夫", cityEn: "Maldives", countryZh: "馬爾代夫", countryEn: "Maldives",
    region: "south_asia_me", coords: [73.53, 4.19], baseHkd: 3190, medianHkd: 4460, flightMinutes: 405,
    hasDirectFromHkg: false, lccCodes: ["AK"], fscCodes: ["SQ", "HX", "CX"], defaultDurations: [5, 6, 7],
  },
  {
    code: "CAI", cityZh: "開羅", cityEn: "Cairo", countryZh: "埃及", countryEn: "Egypt",
    region: "south_asia_me", coords: [31.41, 30.12], baseHkd: 4680, medianHkd: 6450, flightMinutes: 740,
    hasDirectFromHkg: false, lccCodes: [], fscCodes: ["QR", "EK", "TK"], defaultDurations: [7, 9, 11],
  },
  {
    code: "JNB", cityZh: "約翰內斯堡", cityEn: "Johannesburg", countryZh: "南非", countryEn: "South Africa",
    region: "south_asia_me", coords: [28.24, -26.14], baseHkd: 5490, medianHkd: 7620, flightMinutes: 790,
    hasDirectFromHkg: true, lccCodes: [], fscCodes: ["CX", "QR", "EK"], defaultDurations: [9, 11, 14],
  },
  {
    code: "CPT", cityZh: "開普敦", cityEn: "Cape Town", countryZh: "南非", countryEn: "South Africa",
    region: "south_asia_me", coords: [18.60, -33.97], baseHkd: 5890, medianHkd: 8150, flightMinutes: 890,
    hasDirectFromHkg: false, lccCodes: [], fscCodes: ["QR", "EK", "SQ"], defaultDurations: [9, 12, 14],
  },
  {
    code: "CMN", cityZh: "卡薩布蘭卡", cityEn: "Casablanca", countryZh: "摩洛哥", countryEn: "Morocco",
    region: "south_asia_me", coords: [-7.59, 33.37], baseHkd: 5380, medianHkd: 7480, flightMinutes: 940,
    hasDirectFromHkg: false, lccCodes: [], fscCodes: ["QR", "EK", "TK"], defaultDurations: [9, 11, 14],
  },
];

// Deterministic PRNG (Mulberry32) so SSR and client hydration match 100%
function createRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function next() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const ORIGIN_CONFIG: Record<
  OriginCode,
  {
    priceFactor: number;
    destinations: string[]; // empty = all
    preferredLcc: string[];
    preferredFsc: string[];
  }
> = {
  HKG: {
    priceFactor: 1.0,
    destinations: [],
    preferredLcc: ["UO", "HB"],
    preferredFsc: ["CX", "HX"],
  },
  SZX: {
    priceFactor: 0.89,
    destinations: [],
    preferredLcc: ["AK", "VJ"],
    preferredFsc: ["ZH", "CZ"],
  },
};

const BASE_ANCHOR_DATE = "2026-12-08";

// Real origin coordinates for accurate great-circle flight duration calculation
const ORIGIN_COORDS: Record<OriginCode, [number, number]> = {
  HKG: [113.91, 22.31],
  SZX: [113.81, 22.64],
};

// Connecting-only carriers for specific hubs (e.g. EK connects via DXB, QR via DOH)
const HUB_HOME_DESTINATIONS: Record<string, string[]> = {
  EK: ["DXB"],
  QR: ["DOH"],
  SQ: ["SIN"],
  BR: ["TPE"],
  CI: ["TPE", "KHH"],
  TG: ["BKK"],
  KE: ["ICN"],
  AY: ["HEL"],
  BA: ["LHR"],
  AF: ["CDG"],
  LH: ["FRA"],
  QF: ["SYD", "MEL"],
  AC: ["YVR", "YYZ"],
  UA: ["SFO"],
  NH: ["NRT"],
  JL: ["NRT"],
};

function estimateFlightMinutes(
  originCoords: [number, number],
  destCoords: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const [lng1, lat1] = originCoords;
  const [lng2, lat2] = destCoords;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const distKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Average commercial cruise + taxi/climb buffer (~790 km/h + 40 min)
  const mins = Math.round((distKm / 790) * 60 + 40);
  return Math.max(75, Math.round(mins / 5) * 5);
}

function canAirlineFlyDirect(
  origin: OriginCode,
  destination: string,
  airlineCode: string,
  seedHasDirectFromHkg: boolean
): boolean {
  const homes = HUB_HOME_DESTINATIONS[airlineCode];
  if (homes) {
    // Non-local hub carrier only flies direct if either origin or destination is its home hub
    return homes.includes(origin) || homes.includes(destination);
  }
  if (origin === "HKG") return seedHasDirectFromHkg;
  return true;
}

function buildRouteDeal(origin: OriginCode, seed: DestinationSeed): RouteDeal {
  const cfg = ORIGIN_CONFIG[origin];
  const rng = createRng(`${origin}-${seed.code}-2026`);
  const directMinutes = estimateFlightMinutes(ORIGIN_COORDS[origin], seed.coords);

  const baseHkd = Math.round((seed.baseHkd * cfg.priceFactor) / 10) * 10;
  const median90dHkd = Math.round((seed.medianHkd * cfg.priceFactor) / 10) * 10;
  const flashFactor = seed.flashDropFactor ?? 1.0;

  // Build candidate airlines for this origin-destination pair
  const lccPool = seed.lccCodes.length > 0 ? seed.lccCodes : [];
  const fscPool = seed.fscCodes.length > 0 ? seed.fscCodes : cfg.preferredFsc;

  const chips: FareDateChip[] = [];
  // Generate 18-22 date chips spread across 7 months (~205 days)
  const totalChips = 18 + Math.floor(rng() * 5);
  const usedDepartDates = new Set<string>();

  for (let i = 0; i < totalChips; i++) {
    const monthBucket = Math.floor((i / totalChips) * 7); // 0..6
    const dayOffset = monthBucket * 29 + 2 + Math.floor(rng() * 25);
    const departDate = addDays(BASE_ANCHOR_DATE, dayOffset);
    if (usedDepartDates.has(departDate)) continue;
    usedDepartDates.add(departDate);

    const days =
      seed.defaultDurations[Math.floor(rng() * seed.defaultDurations.length)];
    const returnDate = addDays(departDate, days);
    const holidayTag = matchHolidayTag(departDate, returnDate);

    // Decide carrier: mix of LCC and FSC if both exist
    const useLcc = lccPool.length > 0 && (fscPool.length === 0 || rng() < 0.62);
    const airlineCode = useLcc
      ? lccPool[Math.floor(rng() * lccPool.length)]
      : fscPool[Math.floor(rng() * fscPool.length)];
    const airline = AIRLINES[airlineCode] ?? AIRLINES.CX;

    // Price variation
    let multiplier = 0.94 + rng() * 0.42;
    if (i === 1 && flashFactor < 1) {
      multiplier = flashFactor; // Guaranteed flash-deal slot
    } else if (holidayTag) {
      multiplier += 0.14; // Holidays cost slightly more unless a deal
    }
    if (airline.type === "FSC" && lccPool.length > 0) {
      multiplier += 0.24; // FSC premium over LCC bare fare
    }

    const basePriceHkd = Math.round((baseHkd * multiplier) / 10) * 10;
    const directPossible = canAirlineFlyDirect(
      origin,
      seed.code,
      airline.code,
      seed.hasDirectFromHkg
    );
    const isDirect =
      directPossible &&
      (origin === "HKG"
        ? airline.type === "LCC" || rng() < 0.85
        : rng() < 0.72);
    const stops: 0 | 1 = isDirect ? 0 : 1;
    const flightMinutes = directMinutes + (stops === 1 ? 140 + Math.floor(rng() * 85) : 0);
    const isRedEye = airline.type === "LCC" ? rng() < 0.32 : rng() < 0.14;

    const discountPct = (median90dHkd - basePriceHkd) / median90dHkd;
    let tier: PriceTier = "standard";
    if (discountPct >= 0.34) tier = "steal";
    else if (discountPct >= 0.24) tier = "great";
    else if (discountPct >= 0.14) tier = "good";

    chips.push({
      departDate,
      returnDate,
      days,
      basePriceHkd,
      bagFee20kgHkd: airline.bagFee20kgHkd,
      airlineCode: airline.code,
      carrierType: airline.type,
      stops,
      flightMinutes,
      isRedEye,
      tier,
      holidayTag,
    });
  }

  chips.sort((a, b) => a.departDate.localeCompare(b.departDate));

  const lowestChipPrice = Math.min(...chips.map((c) => c.basePriceHkd));
  const historicLowHkd = Math.round((lowestChipPrice * (0.93 + rng() * 0.06)) / 10) * 10;
  const wowDelta = Math.round(((rng() - 0.52) * baseHkd * 0.14) / 10) * 10;
  const lastWeekLowestHkd = Math.max(historicLowHkd, lowestChipPrice - wowDelta);

  // Build 14-point 90-day price history ending on 2026-12-05
  const priceHistory: PriceHistoryPoint[] = [];
  for (let p = 13; p >= 0; p--) {
    const ptDate = addDays("2026-12-05", -p * 7);
    const wave = Math.sin(p * 0.65 + rng() * 0.4) * (median90dHkd - baseHkd) * 0.45;
    const priceHkd =
      p === 0
        ? lowestChipPrice
        : Math.max(
            historicLowHkd,
            Math.round((median90dHkd * 0.92 + wave + (rng() - 0.5) * 160) / 10) * 10
          );
    priceHistory.push({ date: ptDate, priceHkd });
  }

  return {
    id: `${origin}-${seed.code}`,
    origin,
    destination: seed.code,
    cityZh: seed.cityZh,
    cityEn: seed.cityEn,
    countryZh: seed.countryZh,
    countryEn: seed.countryEn,
    airportZh: seed.airportZh,
    airportEn: seed.airportEn,
    region: seed.region,
    coords: seed.coords,
    cabin: "economy",
    median90dHkd,
    historicLowHkd,
    lastWeekLowestHkd,
    bestFlightMinutes: Math.min(...chips.map((c) => c.flightMinutes)),
    hasDirect: chips.some((c) => c.stops === 0),
    cheapestLccCode: lccPool[0],
    cheapestFscCode: fscPool[0],
    chips,
    priceHistory,
    updatedAt: "2026-12-05T10:30:00+08:00",
  };
}

const DEALS_CACHE: Partial<Record<OriginCode, RouteDeal[]>> = {};

export function getDealsForOrigin(origin: OriginCode): RouteDeal[] {
  if (DEALS_CACHE[origin]) return DEALS_CACHE[origin]!;

  const cfg = ORIGIN_CONFIG[origin];
  const seeds =
    cfg.destinations.length === 0
      ? DESTINATION_SEEDS
      : DESTINATION_SEEDS.filter(
          (s) => cfg.destinations.includes(s.code) && s.code !== origin
        );

  const deals = seeds
    .filter((s) => s.code !== origin)
    .map((s) => buildRouteDeal(origin, s));

  DEALS_CACHE[origin] = deals;
  return deals;
}
