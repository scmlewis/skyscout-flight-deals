"use client";

import { useState } from "react";
import { formatPrice } from "@/data/airlines";
import type { CurrencyCode, Locale, PriceHistoryPoint } from "@/types/flight";

interface PriceSparklineProps {
  points: PriceHistoryPoint[];
  median90dHkd: number;
  historicLowHkd: number;
  currentPriceHkd: number;
  currency: CurrencyCode;
  locale: Locale;
}

export function PriceSparkline({
  points,
  median90dHkd,
  historicLowHkd,
  currentPriceHkd,
  currency,
  locale,
}: PriceSparklineProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const isZh = locale === "zh-HK";

  const width = 460;
  const height = 132;
  const padX = 12;
  const padY = 16;

  const allVals = [...points.map((p) => p.priceHkd), median90dHkd, historicLowHkd];
  const minVal = Math.min(...allVals) * 0.94;
  const maxVal = Math.max(...allVals) * 1.05;
  const range = Math.max(1, maxVal - minVal);

  const toX = (i: number) =>
    padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
  const toY = (v: number) =>
    height - padY - ((v - minVal) / range) * (height - padY * 2);

  const coords = points.map((p, i) => ({ x: toX(i), y: toY(p.priceHkd), ...p }));
  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

  const medianY = toY(median90dHkd);
  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  const ratio = currentPriceHkd / median90dHkd;
  const signal =
    ratio <= 0.78
      ? {
          labelZh: "罕見低位 · 適合入手",
          labelEn: "Rare Low · Buy Now",
          cls: "bg-orange-600/10 text-orange-700 dark:text-orange-400 border-orange-600/30",
        }
      : ratio <= 0.92
        ? {
            labelZh: "低於 90 日中位",
            labelEn: "Below 90d Median",
            cls: "bg-blue-600/10 text-blue-700 dark:text-blue-400 border-blue-600/30",
          }
        : {
            labelZh: "正常票價區間",
            labelEn: "Typical Fare Range",
            cls: "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
          };

  const isSinglePoint = points.length < 2;

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
        <div>
          <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            {isZh ? "過去 90 日票價走勢" : "90-Day Fare Trend"}
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            {activePoint?.date ?? new Date().toISOString().slice(0, 10)} ·{" "}
            <strong className="text-zinc-950 dark:text-white">
              {formatPrice(activePoint?.priceHkd ?? currentPriceHkd, currency)}
            </strong>
          </p>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${signal.cls}`}
        >
          {isZh ? signal.labelZh : signal.labelEn}
        </span>
      </div>

      {isSinglePoint ? (
        <div className="my-2 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/40 px-3.5 py-4 text-center space-y-1">
          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {isZh
              ? "今日首次收錄此即時航線 · 暫無歷史走勢圖"
              : "Live route newly discovered today — history chart not yet available"}
          </p>
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
            {isZh
              ? `目前即時票價 ${formatPrice(currentPriceHkd, currency)} · 估算中位 ${formatPrice(median90dHkd, currency)}`
              : `Current live fare ${formatPrice(currentPriceHkd, currency)} · Est. median ${formatPrice(median90dHkd, currency)}`}
          </p>
        </div>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-32 overflow-visible touch-none select-none cursor-crosshair"
            onMouseLeave={() => setHoverIdx(null)}
            onPointerLeave={() => setHoverIdx(null)}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
              const idx = Math.round(
                ((relX - padX) / Math.max(1, width - padX * 2)) * (points.length - 1)
              );
              setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
            }}
            onPointerMove={(e) => {
              if (e.pointerType === "touch" || e.buttons > 0 || e.pointerType === "mouse") {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
                const idx = Math.round(
                  ((relX - padX) / Math.max(1, width - padX * 2)) * (points.length - 1)
                );
                setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
              }
            }}
          >
            <defs>
              <linearGradient id="cobaltAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            <line
              x1={padX}
              x2={width - padX}
              y1={medianY}
              y2={medianY}
              stroke="currentColor"
              className="text-zinc-300 dark:text-zinc-700"
              strokeDasharray="4 4"
              strokeWidth="1"
            />

            <path d={areaPath} fill="url(#cobaltAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {coords.map((c, i) => {
              const isActive =
                hoverIdx === i || (hoverIdx === null && i === coords.length - 1);
              return (
                <g key={c.date} onMouseEnter={() => setHoverIdx(i)} className="cursor-pointer">
                  <circle cx={c.x} cy={c.y} r="10" fill="transparent" />
                  {isActive && (
                    <>
                      <circle cx={c.x} cy={c.y} r="5.5" fill="#2563eb" fillOpacity="0.22" />
                      <circle cx={c.x} cy={c.y} r="3" fill="#2563eb" />
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500 tabular-nums">
            <span>{points[0]?.date}</span>
            <span>
              {isZh ? "90日中位 " : "90d Med "}
              {formatPrice(median90dHkd, currency)} · {isZh ? "近季最低 " : "Low "}
              {formatPrice(historicLowHkd, currency)}
            </span>
            <span>{points[points.length - 1]?.date}</span>
          </div>
        </>
      )}
    </div>
  );
}
