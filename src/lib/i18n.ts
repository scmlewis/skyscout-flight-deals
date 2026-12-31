import type { Locale, RegionKey, SortOption } from "@/types/flight";

export const REGION_LABELS: Record<RegionKey, { zh: string; en: string }> = {
  japan: { zh: "日本", en: "Japan" },
  southeast_asia: { zh: "東南亞", en: "SE Asia" },
  northeast_asia: { zh: "台韓東北亞", en: "Taiwan & Korea" },
  europe: { zh: "歐洲", en: "Europe" },
  americas_oceania: { zh: "美加澳紐", en: "Americas & Oceania" },
  south_asia_me: { zh: "中東非及南亞", en: "ME, Africa & S. Asia" },
};

export const SORT_LABELS: Record<SortOption, { zh: string; en: string }> = {
  price_asc: { zh: "最平價錢", en: "Lowest Price" },
  discount_desc: { zh: "最大跌幅 %", en: "Biggest Drop %" },
  deal_score_desc: { zh: "性價比評分", en: "Best Deal Score" },
  duration_asc: { zh: "最短航程", en: "Shortest Flight" },
  soonest: { zh: "最快出發", en: "Soonest Depart" },
};

const WEEKDAYS_ZH = ["日", "一", "二", "三", "四", "五", "六"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatChipDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const day = d.getUTCDate();
  const wd = d.getUTCDay();
  if (locale === "zh-HK") {
    return `${day}號 (${WEEKDAYS_ZH[wd]})`;
  }
  return `${day} ${WEEKDAYS_EN[wd]}`;
}

export function formatShortDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const wd = d.getUTCDay();
  if (locale === "zh-HK") {
    return `${m}/${day} (${WEEKDAYS_ZH[wd]})`;
  }
  return `${day} ${MONTHS_EN[m - 1]}`;
}

export function formatMonthHeading(yyyyMm: string, locale: Locale): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  const currentYear = new Date().getUTCFullYear();
  if (locale === "zh-HK") {
    return y === currentYear ? `${m}月` : `${String(y).slice(2)}/${m}月`;
  }
  return `${MONTHS_EN[m - 1]} ${String(y).slice(2)}`;
}

export function formatDuration(minutes: number, locale: Locale): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "zh-HK") {
    return m > 0 ? `${h}小時${m}分` : `${h}小時`;
  }
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatFullDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const wd = d.getUTCDay();
  if (locale === "zh-HK") {
    return `${m}月${day}日 (${WEEKDAYS_ZH[wd]})`;
  }
  return `${MONTHS_EN[m - 1]} ${day} (${WEEKDAYS_EN[wd]})`;
}
