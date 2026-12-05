import type { OriginCode } from "@/types/flight";

export interface BookingProviderLink {
  id: "google" | "skyscanner" | "trip" | "kayak";
  label: string;
  badge?: string;
  url: string;
}

/**
 * Generates clean, pre-filled multi-provider outbound deep-links for any route & date pair.
 */
export function buildBookingLinks(
  origin: OriginCode,
  destination: string,
  departDate: string,
  returnDate: string,
  directOnly = false
): BookingProviderLink[] {
  const compactDep = departDate.replaceAll("-", "").slice(2); // YYMMDD
  const compactRet = returnDate.replaceAll("-", "").slice(2);

  const googleQuery = `Flights from ${origin} to ${destination} on ${departDate} through ${returnDate}${
    directOnly ? " nonstop" : ""
  }`;

  return [
    {
      id: "google",
      label: "Google Flights",
      badge: "Recommended",
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(googleQuery)}&curr=HKD`,
    },
    {
      id: "skyscanner",
      label: "Skyscanner",
      url: `https://www.skyscanner.com.hk/transport/flights/${origin.toLowerCase()}/${destination.toLowerCase()}/${compactDep}/${compactRet}/?preferdirects=${directOnly}`,
    },
    {
      id: "trip",
      label: "Trip.com",
      url: `https://hk.trip.com/flights/${origin.toLowerCase()}-to-${destination.toLowerCase()}/tickets-${origin.toLowerCase()}-${destination.toLowerCase()}?dcity=${origin.toLowerCase()}&acity=${destination.toLowerCase()}&ddate=${departDate}&rdate=${returnDate}&flighttype=rt&class=y`,
    },
    {
      id: "kayak",
      label: "KAYAK",
      url: `https://www.kayak.com.hk/flights/${origin}-${destination}/${departDate}/${returnDate}?sort=bestflight_a${
        directOnly ? "&fs=stops=0" : ""
      }`,
    },
  ];
}
