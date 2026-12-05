import { NextResponse } from "next/server";
import { fetchDealsWithFallback } from "@/lib/providers/flightProvider";
import type { OriginCode } from "@/types/flight";

const VALID_ORIGINS: OriginCode[] = ["HKG", "MFM", "SZX", "CAN", "TPE", "SIN"];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawOrigin = (searchParams.get("origin") ?? "HKG").toUpperCase() as OriginCode;
  const origin: OriginCode = VALID_ORIGINS.includes(rawOrigin) ? rawOrigin : "HKG";

  const result = await fetchDealsWithFallback(origin);

  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=43200",
    },
  });
}
