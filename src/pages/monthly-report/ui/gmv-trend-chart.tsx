import * as React from "react"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import { diffColor, diffPct, formatDiffPct } from "../model/format"
import { ChartReveal } from "@/shared/ui/chart-reveal"

export type GmvTrendPoint = {
  /** Axis label, e.g. "Aug". */
  month: string
  /** Tooltip heading, e.g. "Aug 2026". */
  fullLabel: string
  /** Raw baht. */
  value: number
  displayValue: string
}

interface GmvTrendChartProps {
  data: GmvTrendPoint[]
  title?: string
  /**
   * Same length and index alignment as `data` — previousYearData[i] is the
   * same calendar month as data[i], one year earlier. Draws a dashed
   * overlay line plus a YoY %-diff in the tooltip. Omit to hide both.
   */
  previousYearData?: GmvTrendPoint[]
}

export function GmvTrendChart({
  data,
  title,
  previousYearData,
}: GmvTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)

  const monthCount = data.length
  const computedTitle =
    title ??
    (monthCount > 0
      ? `GMV Trend (${monthCount} Month${monthCount > 1 ? "s" : ""})`
      : "GMV Trend")

  const hasYoy = !!previousYearData && previousYearData.length === data.length && data.length > 0

  // From ฿0 so months with no sales sit on the axis rather than mid-chart.
  const minVal = 0
  const peak = Math.max(0, ...data.map((d) => d.value), ...(previousYearData ?? []).map((d) => d.value))
  const maxVal = peak > 0 ? peak * 1.15 : 1_000_000
  const chartHeight = 260
  const chartWidth = 1000
  const plotTop = 10
  const plotBottom = chartHeight - 40

  const yTicks = [
    { ratio: 1.0, val: maxVal },
    { ratio: 0.66, val: minVal + (maxVal - minVal) * 0.66 },
    { ratio: 0.33, val: minVal + (maxVal - minVal) * 0.33 },
    { ratio: 0.0, val: minVal },
  ].map((tick) => ({
    ...tick,
    y: chartHeight - tick.ratio * (chartHeight - 90) - 50,
    label: formatBahtCompact(tick.val),
  }))

  const xFor = (idx: number) => (idx / (data.length - 1 || 1)) * (chartWidth - 100) + 70
  const yFor = (value: number) => chartHeight - ((value - minVal) / (maxVal - minVal || 1)) * (chartHeight - 90) - 50

  const points = data.map((pt, idx) => ({
    x: xFor(idx),
    y: yFor(pt.value),
    pt,
    idx,
    // MoM: vs the previous point in this same series. undefined (hide the
    // row) only when there's no previous month at all (idx 0); null (show
    // "—") when that previous month exists but had zero sales — same
    // "undefined vs. no baseline" distinction formatDiffPct already draws.
    momPct: idx > 0 ? diffPct(pt.value, data[idx - 1].value) : undefined,
    // YoY: vs the same month a year earlier, when that data was provided.
    yoyPct: hasYoy ? diffPct(pt.value, previousYearData![idx].value) : null,
  }))

  const prevPoints = hasYoy
    ? previousYearData!.map((pt, idx) => ({ x: xFor(idx), y: yFor(pt.value), pt, idx }))
    : []

  const pathD = points.reduce((acc, p, idx) => {
    return `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`
  }, "")

  const prevPathD = prevPoints.reduce((acc, p, idx) => {
    return `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`
  }, "")

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1]?.x ?? 0} ${chartHeight - 40} L ${
          points[0]?.x ?? 0
        } ${chartHeight - 40} Z`
      : ""

  // Width of each hoverable "column" — the midpoint gap between neighboring points
  const columnWidth = points.length > 1 ? points[1].x - points[0].x : chartWidth - 100

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-border/80 bg-card p-6 text-card-foreground shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col">
          <h3 className="text-base font-bold text-foreground">
            {computedTitle}
          </h3>
          {monthCount > 0 && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {data[0]?.fullLabel} — {data[monthCount - 1]?.fullLabel}
            </p>
          )}
        </div>

        {hasYoy && (
          <div className="flex items-center gap-3.5 text-[11px] font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full bg-blue-500" />
              This year
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 rounded-full border-t-2 border-dashed border-muted-foreground/60" />
              Last year
            </span>
          </div>
        )}
      </div>

      <div className="relative mt-4 w-full">
        {/* Floating Tooltip */}
        {hoveredPoint && (
          <div
            className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-full flex-col items-center rounded-xl border border-border bg-popover px-3.5 py-2 shadow-lg text-xs animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
            style={{
              left: `${(hoveredPoint.x / chartWidth) * 100}%`,
              top: `${((hoveredPoint.y - 14) / chartHeight) * 100}%`,
            }}
          >
            <span className="font-bold text-foreground whitespace-nowrap">
              {hoveredPoint.pt.fullLabel}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 font-bold text-primary whitespace-nowrap">
              <span className="size-1.5 rounded-full bg-primary" />
              {hoveredPoint.pt.displayValue}
            </span>
            {hoveredPoint.momPct !== undefined && (
              <span className={`whitespace-nowrap font-semibold ${diffColor(hoveredPoint.momPct)}`}>
                MoM {formatDiffPct(hoveredPoint.momPct)}
              </span>
            )}
            {hasYoy && (
              <span className={`whitespace-nowrap font-semibold ${diffColor(hoveredPoint.yoyPct)}`}>
                YoY {formatDiffPct(hoveredPoint.yoyPct)}
              </span>
            )}
          </div>
        )}

        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full overflow-visible"
        >
          <defs>
            <linearGradient id="gmvGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.00" />
            </linearGradient>
          </defs>

          {/* Y-Axis Grid Lines & Tick Value Labels */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1="55"
                y1={tick.y}
                x2={chartWidth - 10}
                y2={tick.y}
                className="stroke-border/40"
                strokeWidth="1"
                strokeDasharray={tick.ratio === 0 ? undefined : "3 3"}
              />
              <text
                x="46"
                y={tick.y + 3.5}
                textAnchor="end"
                className="fill-muted-foreground/75 text-[10px] font-semibold select-none"
              >
                {tick.label}
              </text>
            </g>
          ))}

          <ChartReveal key={pathD} width={chartWidth} height={chartHeight}>
            {/* Area Fill */}
            <path
              d={areaD}
              fill="url(#gmvGradient)"
            />

            {/* Last-year overlay line — drawn under the current-year line */}
            {hasYoy && (
              <path
                d={prevPathD}
                fill="none"
                className="stroke-muted-foreground/50"
                strokeWidth="2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Trend Line */}
            <path
              d={pathD}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="3"
              className="transition-all duration-300"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Dashed vertical guide line at the hovered column */}
            {hoveredPoint && (
              <line
                x1={hoveredPoint.x}
                y1={plotTop}
                x2={hoveredPoint.x}
                y2={plotBottom}
                className="stroke-primary/40"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {/* Last-year vertex dots, muted — only at the hovered column so the chart doesn't get noisy */}
            {hasYoy && hoveredIdx !== null && prevPoints[hoveredIdx] && (
              <circle
                cx={prevPoints[hoveredIdx].x}
                cy={prevPoints[hoveredIdx].y}
                r="4"
                className="fill-muted-foreground/60 stroke-background"
                strokeWidth="2"
              />
            )}

            {/* Vertex Points and Hover Columns */}
            {points.map((p) => {
              const isHovered = hoveredIdx === p.idx
              return (
                <g key={p.pt.fullLabel} className="cursor-pointer">
                  {/* Point dot */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? "5.5" : "4"}
                    className={`transition-all duration-200 ${
                      isHovered
                        ? "fill-blue-600 stroke-background"
                        : "fill-blue-500 stroke-background"
                    }`}
                    strokeWidth="2"
                  />

                  {/* Month labels along x-axis (Exact 1:1 X Alignment) */}
                  <text
                    x={p.x}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    className={`text-[12px] select-none transition-colors ${
                      isHovered
                        ? "fill-primary font-bold"
                        : "fill-muted-foreground/80 font-semibold"
                    }`}
                  >
                    {p.pt.month}
                  </text>

                  {/* Invisible wide hit-area — hovering anywhere in this month's column triggers the tooltip */}
                  <rect
                    x={p.x - columnWidth / 2}
                    y={0}
                    width={columnWidth}
                    height={chartHeight}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(p.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                </g>
              )
            })}
          </ChartReveal>
        </svg>
      </div>
    </div>
  )
}
