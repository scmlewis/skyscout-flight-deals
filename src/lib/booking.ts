import type { CurrencyCode, OriginCode } from "@/types/flight";

export interface BookingProviderLink {
  id: "google" | "skyscanner" | "trip" | "kayak";
  label: string;
  badge?: string;
  url: string;
}

function getRegionalHosts(origin: OriginCode) {
  switch (origin) {
    case "TPE":
      return {
        skyscanner: "www.skyscanner.com.tw",
        trip: "tw.trip.com",
        kayak: "www.tw.kayak.com",
      };
    case "SIN":
      return {
        skyscanner: "www.skyscanner.com.sg",
        trip: "sg.trip.com",
        kayak: "www.kayak.sg",
      };
    default:
      return {
        skyscanner: "www.skyscanner.com.hk",
        trip: "hk.trip.com",
        kayak: "www.kayak.com.hk",
      };
  }
}

/**
 * Generates clean, pre-filled multi-provider outbound deep-links for any route & date pair.
 */
export function buildBookingLinks(
  origin: OriginCode,
  destination: string,
  departDate: string,
  returnDate: string,
  directOnly = false,
  currency: CurrencyCode = "HKD"
): BookingProviderLink[] {
  const compactDep = departDate.replaceAll("-", "").slice(2); // YYMMDD
  const compactRet = returnDate.replaceAll("-", "").slice(2);
  const hosts = getRegionalHosts(origin);

  const googleQuery = `Flights from ${origin} to ${destination} on ${departDate} through ${returnDate}${
    directOnly ? " nonstop" : ""
  }`;

  return [
    {
      id: "google",
      label: "Google Flights",
      badge: "Recommended",
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(googleQuery)}&curr=${currency}`,
    },
    {
      id: "skyscanner",
      label: "Skyscanner",
      url: `https://${hosts.skyscanner}/transport/flights/${origin.toLowerCase()}/${destination.toLowerCase()}/${compactDep}/${compactRet}/?preferdirects=${directOnly}&currency=${currency}`,
    },
    {
      id: "trip",
      label: "Trip.com",
      url: `https://${hosts.trip}/flights/${origin.toLowerCase()}-to-${destination.toLowerCase()}/tickets-${origin.toLowerCase()}-${destination.toLowerCase()}?dcity=${origin.toLowerCase()}&acity=${destination.toLowerCase()}&ddate=${departDate}&rdate=${returnDate}&flighttype=rt&class=y&curr=${currency}`,
    },
    {
      id: "kayak",
      label: "KAYAK",
      url: `https://${hosts.kayak}/flights/${origin}-${destination}/${departDate}/${returnDate}?sort=bestflight_a${
        directOnly ? "&fs=stops=0" : ""
      }`,
    },
  ];
}
