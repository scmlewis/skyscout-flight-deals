import { Suspense } from "react";
import { FlightDealsApp } from "@/components/FlightDealsApp";
import { fetchDealsWithFallback } from "@/lib/providers/flightProvider";

export default async function HomePage() {
  const [hkg, szx] = await Promise.all([
    fetchDealsWithFallback("HKG"),
    fetchDealsWithFallback("SZX"),
  ]);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
          Loading SkyScout Flight Deals...
        </div>
      }
    >
      <FlightDealsApp initialSnapshots={{ HKG: hkg, SZX: szx }} />
    </Suspense>
  );
}
