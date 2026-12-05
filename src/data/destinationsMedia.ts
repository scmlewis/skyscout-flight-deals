import type { OriginCode, RegionKey } from "@/types/flight";

export const AIRPORT_FULL_NAMES: Record<
  OriginCode,
  { zh: string; en: string; terminalHintZh: string; terminalHintEn: string }
> = {
  HKG: {
    zh: "香港國際機場",
    en: "Hong Kong Intl Airport",
    terminalHintZh: "赤鱲角 · T1",
    terminalHintEn: "Chek Lap Kok · T1",
  },
  MFM: {
    zh: "澳門國際機場",
    en: "Macau Intl Airport",
    terminalHintZh: "氹仔",
    terminalHintEn: "Taipa",
  },
  SZX: {
    zh: "深圳寶安國際機場",
    en: "Shenzhen Bao'an Intl",
    terminalHintZh: "T3 航站樓",
    terminalHintEn: "Terminal 3",
  },
  CAN: {
    zh: "廣州白雲國際機場",
    en: "Guangzhou Baiyun Intl",
    terminalHintZh: "T1 / T2",
    terminalHintEn: "T1 / T2",
  },
  TPE: {
    zh: "台北桃園國際機場",
    en: "Taipei Taoyuan Intl",
    terminalHintZh: "第一 / 二航廈",
    terminalHintEn: "T1 / T2",
  },
  SIN: {
    zh: "新加坡樟宜機場",
    en: "Singapore Changi Airport",
    terminalHintZh: "T1 – T4",
    terminalHintEn: "T1 – T4",
  },
};

/**
 * Curated, high-resolution Unsplash destination photography (stable photo IDs, w=800&q=75).
 * Falls back cleanly by region if a destination code isn't explicitly mapped.
 */
const DESTINATION_PHOTOS: Record<string, string> = {
  NRT: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=75", // Tokyo skyline
  KIX: "https://images.unsplash.com/photo-1590559899731-a382839e5549?auto=format&fit=crop&w=800&q=75", // Osaka Dotonbori / castle
  FUK: "https://images.unsplash.com/photo-1578469645742-46cae010e5d4?auto=format&fit=crop&w=800&q=75", // Japan shrine/city
  CTS: "https://images.unsplash.com/photo-1548690312-e3b507d8c110?auto=format&fit=crop&w=800&q=75", // Sapporo winter snow
  OKA: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=75", // Tropical turquoise beach
  DAD: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=75", // Da Nang Vietnam coast
  BKK: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=800&q=75", // Bangkok Wat Arun
  CNX: "https://images.unsplash.com/photo-1598935898639-81586f7d2129?auto=format&fit=crop&w=800&q=75", // Chiang Mai temple
  HKT: "https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=800&q=75", // Phuket bay
  SIN: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=75", // Singapore Marina Bay
  KUL: "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=800&q=75", // Kuala Lumpur skyline
  DPS: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=75", // Bali rice terraces/temple
  TPE: "https://images.unsplash.com/photo-1470004914212-05527e49370b?auto=format&fit=crop&w=800&q=75", // Taipei 101
  KHH: "https://images.unsplash.com/photo-1552993873-0dd1110e025f?auto=format&fit=crop&w=800&q=75", // Taiwan coast/harbor
  ICN: "https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=800&q=75", // Seoul skyline
  PUS: "https://images.unsplash.com/photo-1538485399081-7191377e8241?auto=format&fit=crop&w=800&q=75", // Busan coast
  LHR: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=75", // London Bridge
  FCO: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=75", // Rome Colosseum
  CDG: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=75", // Paris Eiffel Tower
  AMS: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=800&q=75", // Amsterdam canals
  HEL: "https://images.unsplash.com/photo-1538332576228-eb5b4c4de6f5?auto=format&fit=crop&w=800&q=75", // Helsinki architecture
  BCN: "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=75", // Barcelona
  SYD: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=75", // Sydney Opera House
  MEL: "https://images.unsplash.com/photo-1514395462725-fb4566210144?auto=format&fit=crop&w=800&q=75", // Melbourne skyline
  AKL: "https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=800&q=75", // Auckland harbor
  YVR: "https://images.unsplash.com/photo-1559511260-66a654ae982a?auto=format&fit=crop&w=800&q=75", // Vancouver mountains
  SFO: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=75", // Golden Gate Bridge
  DXB: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=75", // Dubai skyline
  MLE: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=75", // Maldives water
};

const REGION_FALLBACK_PHOTOS: Record<RegionKey, string> = {
  japan: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=75",
  southeast_asia: "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=800&q=75",
  northeast_asia: "https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=800&q=75",
  europe: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=800&q=75",
  americas_oceania: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=75",
  south_asia_me: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=75",
};

export function getDestinationPhoto(code: string, region: RegionKey): string {
  return DESTINATION_PHOTOS[code] ?? REGION_FALLBACK_PHOTOS[region];
}
