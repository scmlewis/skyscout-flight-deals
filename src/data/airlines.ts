import type { AirlineInfo, CurrencyCode, OriginCode } from "@/types/flight";

export const AIRLINES: Record<string, AirlineInfo> = {
  UO: { code: "UO", nameZh: "香港快運", nameEn: "HK Express", type: "LCC", bagFee20kgHkd: 580, alliance: "Independent" },
  HB: { code: "HB", nameZh: "大灣區航空", nameEn: "Greater Bay Airlines", type: "LCC", bagFee20kgHkd: 520, alliance: "Independent" },
  MM: { code: "MM", nameZh: "樂桃航空", nameEn: "Peach Aviation", type: "LCC", bagFee20kgHkd: 560, alliance: "Independent" },
  TR: { code: "TR", nameZh: "酷航", nameEn: "Scoot", type: "LCC", bagFee20kgHkd: 540, alliance: "Independent" },
  AK: { code: "AK", nameZh: "亞洲航空", nameEn: "AirAsia", type: "LCC", bagFee20kgHkd: 480, alliance: "Independent" },
  "7C": { code: "7C", nameZh: "濟州航空", nameEn: "Jeju Air", type: "LCC", bagFee20kgHkd: 520, alliance: "Independent" },
  VJ: { code: "VJ", nameZh: "越捷航空", nameEn: "Vietjet Air", type: "LCC", bagFee20kgHkd: 460, alliance: "Independent" },
  "5J": { code: "5J", nameZh: "宿霧太平洋", nameEn: "Cebu Pacific", type: "LCC", bagFee20kgHkd: 450, alliance: "Independent" },
  CX: { code: "CX", nameZh: "國泰航空", nameEn: "Cathay Pacific", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  HX: { code: "HX", nameZh: "香港航空", nameEn: "Hong Kong Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "Independent" },
  NH: { code: "NH", nameZh: "全日空", nameEn: "ANA", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  JL: { code: "JL", nameZh: "日本航空", nameEn: "Japan Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  BR: { code: "BR", nameZh: "長榮航空", nameEn: "EVA Air", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  CI: { code: "CI", nameZh: "中華航空", nameEn: "China Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "SkyTeam" },
  SQ: { code: "SQ", nameZh: "新加坡航空", nameEn: "Singapore Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  TG: { code: "TG", nameZh: "泰國航空", nameEn: "Thai Airways", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  KE: { code: "KE", nameZh: "大韓航空", nameEn: "Korean Air", type: "FSC", bagFee20kgHkd: 0, alliance: "SkyTeam" },
  NX: { code: "NX", nameZh: "澳門航空", nameEn: "Air Macau", type: "FSC", bagFee20kgHkd: 0, alliance: "Independent" },
  CZ: { code: "CZ", nameZh: "中國南方航空", nameEn: "China Southern", type: "FSC", bagFee20kgHkd: 0, alliance: "Independent" },
  ZH: { code: "ZH", nameZh: "深圳航空", nameEn: "Shenzhen Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  EK: { code: "EK", nameZh: "阿聯酋航空", nameEn: "Emirates", type: "FSC", bagFee20kgHkd: 0, alliance: "Independent" },
  QR: { code: "QR", nameZh: "卡塔爾航空", nameEn: "Qatar Airways", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  BA: { code: "BA", nameZh: "英國航空", nameEn: "British Airways", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  AF: { code: "AF", nameZh: "法國航空", nameEn: "Air France", type: "FSC", bagFee20kgHkd: 0, alliance: "SkyTeam" },
  LH: { code: "LH", nameZh: "漢莎航空", nameEn: "Lufthansa", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  AY: { code: "AY", nameZh: "芬蘭航空", nameEn: "Finnair", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  QF: { code: "QF", nameZh: "澳洲航空", nameEn: "Qantas", type: "FSC", bagFee20kgHkd: 0, alliance: "oneworld" },
  AC: { code: "AC", nameZh: "加拿大航空", nameEn: "Air Canada", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
  UA: { code: "UA", nameZh: "聯合航空", nameEn: "United Airlines", type: "FSC", bagFee20kgHkd: 0, alliance: "Star Alliance" },
};

export interface OriginMeta {
  code: OriginCode;
  cityZh: string;
  cityEn: string;
  group: "gba" | "apac";
  flag: string;
}

export const ORIGINS: OriginMeta[] = [
  { code: "HKG", cityZh: "香港", cityEn: "Hong Kong", group: "gba", flag: "🇭🇰" },
  { code: "MFM", cityZh: "澳門", cityEn: "Macau", group: "gba", flag: "🇲🇴" },
  { code: "SZX", cityZh: "深圳", cityEn: "Shenzhen", group: "gba", flag: "🇨🇳" },
  { code: "CAN", cityZh: "廣州", cityEn: "Guangzhou", group: "gba", flag: "🇨🇳" },
  { code: "TPE", cityZh: "台北", cityEn: "Taipei", group: "apac", flag: "🇹🇼" },
  { code: "SIN", cityZh: "新加坡", cityEn: "Singapore", group: "apac", flag: "🇸🇬" },
];

export const CURRENCIES: Record<
  CurrencyCode,
  { symbol: string; rateFromHkd: number; label: string }
> = {
  HKD: { symbol: "HK$", rateFromHkd: 1, label: "HKD" },
  MOP: { symbol: "MOP$", rateFromHkd: 1.03, label: "MOP" },
  TWD: { symbol: "NT$", rateFromHkd: 4.12, label: "TWD" },
  SGD: { symbol: "S$", rateFromHkd: 0.172, label: "SGD" },
  USD: { symbol: "US$", rateFromHkd: 0.128, label: "USD" },
  JPY: { symbol: "¥", rateFromHkd: 19.6, label: "JPY" },
};

export function formatPrice(hkd: number, currency: CurrencyCode): string {
  const { symbol, rateFromHkd } = CURRENCIES[currency];
  const converted = Math.round(hkd * rateFromHkd);
  return `${symbol}${converted.toLocaleString("en-US")}`;
}
