"use client";

import { useEffect, useRef } from "react";
import {
  createChart,
  ColorType,
  CandlestickSeries,
  AreaSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Bar } from "@/lib/alpaca";

export type ChartKind = "candlestick" | "line";

function toCssColor(variable: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

export default function PriceChart({ bars, kind }: { bars: Bar[]; kind: ChartKind }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | ISeriesApi<"Area"> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const textColor = toCssColor("--text-secondary", "#9a9ea6");
    const gridColor = toCssColor("--border-hairline", "rgba(255,255,255,0.08)");

    const chart = createChart(containerRef.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor },
      grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } },
      rightPriceScale: { borderColor: gridColor },
      timeScale: { borderColor: gridColor, timeVisible: true, secondsVisible: false },
      crosshair: { mode: 0 },
      autoSize: true,
    });
    chartRef.current = chart;

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (seriesRef.current) {
      chart.removeSeries(seriesRef.current);
      seriesRef.current = null;
    }

    const gain = toCssColor("--gain", "#16c784");
    const loss = toCssColor("--loss", "#e4544c");
    const accent = toCssColor("--accent", "#5b8def");

    if (kind === "candlestick") {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: gain,
        downColor: loss,
        borderVisible: false,
        wickUpColor: gain,
        wickDownColor: loss,
      });
      series.setData(
        bars.map((b) => ({
          time: (new Date(b.t).getTime() / 1000) as UTCTimestamp,
          open: b.o,
          high: b.h,
          low: b.l,
          close: b.c,
        }))
      );
      seriesRef.current = series;
    } else {
      const series = chart.addSeries(AreaSeries, {
        lineColor: accent,
        topColor: "rgba(91,141,239,0.25)",
        bottomColor: "rgba(91,141,239,0.02)",
        lineWidth: 2,
      });
      series.setData(
        bars.map((b) => ({ time: (new Date(b.t).getTime() / 1000) as UTCTimestamp, value: b.c }))
      );
      seriesRef.current = series;
    }

    chart.timeScale().fitContent();
  }, [bars, kind]);

  return <div ref={containerRef} className="h-full w-full" />;
}
