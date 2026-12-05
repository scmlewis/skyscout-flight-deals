import { NextResponse } from "next/server";
import { fetchDealsWithFallback } from "@/lib/providers/flightProvider";
import type { OriginCode } from "@/types/flight";

const HUBS: OriginCode[] = ["HKG", "MFM", "SZX", "CAN", "TPE", "SIN"];

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const results = await Promise.all(
    HUBS.map(async (origin) => {
      const data = await fetchDealsWithFallback(origin);
      return {
        origin,
        source: data.source,
        routeCount: data.deals.length,
        fetchedAt: data.fetchedAt,
      };
    })
  );

  return NextResponse.json({
    ok: true,
    refreshedAt: new Date().toISOString(),
    hubs: results,
  });
}
