import { Suspense } from "react";
import { FlightDealsApp } from "@/components/FlightDealsApp";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
          Loading SkyScout Flight Deals...
        </div>
      }
    >
      <FlightDealsApp />
    </Suspense>
  );
}
