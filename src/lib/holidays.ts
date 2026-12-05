import type { PublicHolidayPreset } from "@/types/flight";

/**
 * Upcoming HK / Regional public holiday windows (Dec 2026 – Jul 2027)
 * designed around "請 X 放 Y" (leave-day optimization).
 */
export const PUBLIC_HOLIDAY_PRESETS: PublicHolidayPreset[] = [
  {
    id: "christmas",
    labelZh: "聖誕跨年",
    labelEn: "Christmas & NY",
    tipZh: "請 3 放 9",
    tipEn: "3d leave → 9d off",
    startDate: "2026-12-23",
    endDate: "2027-01-03",
    leaveDaysNeeded: 3,
    totalDaysOff: 9,
  },
  {
    id: "cny",
    labelZh: "農曆新年",
    labelEn: "Lunar New Year",
    tipZh: "請 2 放 9",
    tipEn: "2d leave → 9d off",
    startDate: "2027-02-05",
    endDate: "2027-02-15",
    leaveDaysNeeded: 2,
    totalDaysOff: 9,
  },
  {
    id: "easter",
    labelZh: "復活節 + 清明",
    labelEn: "Easter + Ching Ming",
    tipZh: "請 4 放 10",
    tipEn: "4d leave → 10d off",
    startDate: "2027-03-25",
    endDate: "2027-04-06",
    leaveDaysNeeded: 4,
    totalDaysOff: 10,
  },
  {
    id: "labour_day",
    labelZh: "五一 / 佛誕",
    labelEn: "Labour Day / Buddha",
    tipZh: "請 1 放 4",
    tipEn: "1d leave → 4d off",
    startDate: "2027-04-30",
    endDate: "2027-05-16",
    leaveDaysNeeded: 1,
    totalDaysOff: 4,
  },
  {
    id: "dragon_boat",
    labelZh: "端午節長假",
    labelEn: "Dragon Boat",
    tipZh: "請 1 放 4",
    tipEn: "1d leave → 4d off",
    startDate: "2027-06-08",
    endDate: "2027-06-14",
    leaveDaysNeeded: 1,
    totalDaysOff: 4,
  },
];

export function matchHolidayTag(departDate: string, returnDate: string): string | undefined {
  for (const h of PUBLIC_HOLIDAY_PRESETS) {
    if (departDate <= h.endDate && returnDate >= h.startDate) {
      return h.id;
    }
  }
  return undefined;
}
