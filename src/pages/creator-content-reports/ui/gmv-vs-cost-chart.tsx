import * as React from "react"
import type { CreatorMonthlyRow } from "../model/types"
import { ChartReveal } from "@/shared/ui/chart-reveal"

interface GmvVsCostChartProps {
  data: CreatorMonthlyRow[]
}

export function GmvVsCostChart({ data }: GmvVsCostChartProps) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)

  const gmvValues = data.map((d) => d.rawGmv)
  const costValues = data.map((d) => d.rawTotalCost)

  const maxVal = Math.max(...gmvValues, ...costValues) * 1.15
  const minVal = 0

  const chartHeight = 250
  const chartWidth = 900

  const formatYAxisTick = (val: number) => {
    if (val >= 1_000_000) return `฿${(val / 1_000_000).toFixed(1)}M`
    if (val >= 1_000) return `฿${Math.round(val / 1_000)}K`
    return `฿${Math.round(val)}`
  }

  const yTicks = [
    { ratio: 1.0, val: maxVal },
    { ratio: 0.66, val: minVal + (maxVal - minVal) * 0.66 },
    { ratio: 0.33, val: minVal + (maxVal - minVal) * 0.33 },
    { ratio: 0.0, val: minVal },
  ].map((tick) => ({
    ...tick,
    y: chartHeight - tick.ratio * (chartHeight - 80) - 50,
    label: formatYAxisTick(tick.val),
  }))

  const getPoints = (values: number[]) => {
    return values.map((val, idx) => {
      const x = (idx / (values.length - 1 || 1)) * (chartWidth - 95) + 70
      const y = chartHeight - ((val - minVal) / (maxVal - minVal || 1)) * (chartHeight - 80) - 50
      return { x, y, val }
    })
  }

  const gmvPoints = getPoints(gmvValues)
  const costPoints = getPoints(costValues)

  const makePath = (pts: { x: number; y: number }[]) => {
    return pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "")
  }

  const gmvPath = makePath(gmvPoints)
  const costPath = makePath(costPoints)

  // Width of each hoverable "column" — the gap between neighboring points
  const columnWidth = gmvPoints.length > 1 ? gmvPoints[1].x - gmvPoints[0].x : chartWidth - 95

  return (
    <div className="rounded-xl border border-border/80 bg-card p-6 text-card-foreground shadow-xs">
      {/* Title and Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">GMV vs Total Cost</h3>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-blue-500" />
            <span className="text-muted-foreground">GMV</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-amber-500" />
            <span className="text-muted-foreground">Total Cost</span>
          </div>
        </div>
      </div>

      {/* SVG Chart Container */}
      <div className="relative mt-4 w-full">
        {/* Hover Tooltip Card */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            className="pointer-events-none absolute -top-12 z-20 flex -translate-x-1/2 flex-col items-center rounded-xl border border-border bg-popover/95 px-3.5 py-1.5 shadow-xl text-xs backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
            style={{
              left: `${(hoveredIdx / (data.length - 1)) * ((chartWidth - 95) / chartWidth) * 100 + (70 / chartWidth) * 100}%`,
            }}
          >
            <span className="font-bold text-foreground">
              {data[hoveredIdx]?.month}
            </span>
            <div className="mt-0.5 flex items-center gap-3 text-[11px]">
              <span className="font-bold text-blue-500">
                GMV: {data[hoveredIdx]?.gmv}
              </span>
              <span className="font-bold text-amber-500">
                Cost: {data[hoveredIdx]?.totalCost}
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full overflow-visible"
        >
          {/* Y-Axis Grid Lines & Tick Value Labels */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1="60"
                y1={tick.y}
                x2={chartWidth - 10}
                y2={tick.y}
                className="stroke-border/40"
                strokeWidth="1"
                strokeDasharray={tick.ratio === 0 ? undefined : "3 3"}
              />
              <text
                x="50"
                y={tick.y + 3.5}
                textAnchor="end"
                className="fill-muted-foreground/75 text-[10px] font-semibold select-none"
              >
                {tick.label}
              </text>
            </g>
          ))}

          <ChartReveal key={`${gmvPath}${costPath}`} width={chartWidth} height={chartHeight}>
            {/* GMV Blue Line */}
            <path
              d={gmvPath}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />

            {/* Cost Orange Line */}
            <path
              d={costPath}
              fill="none"
              stroke="#f97316"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />

            {/* Interactive Hover Point Circles */}
            {gmvPoints.map((p, idx) => {
              const isHovered = hoveredIdx === idx
              const costP = costPoints[idx]
              return (
                <g key={data[idx]?.month} className="cursor-pointer">
                  {/* Vertical hover guide */}
                  {isHovered && (
                    <line
                      x1={p.x}
                      y1="10"
                      x2={p.x}
                      y2={chartHeight - 40}
                      className="stroke-primary/40"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* GMV Point */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? "5.5" : "4"}
                    fill="#3b82f6"
                    className="stroke-background transition-all duration-150"
                    strokeWidth="1.5"
                  />

                  {/* Cost Point */}
                  {costP && (
                    <circle
                      cx={costP.x}
                      cy={costP.y}
                      r={isHovered ? "5.5" : "4"}
                      fill="#f97316"
                      className="stroke-background transition-all duration-150"
                      strokeWidth="1.5"
                    />
                  )}

                  {/* Month labels along x-axis (Exact 1:1 X Alignment) */}
                  <text
                    x={p.x}
                    y={chartHeight - 12}
                    textAnchor="middle"
                    className={`text-[12px] select-none transition-colors ${
                      isHovered
                        ? "fill-primary font-bold"
                        : "fill-muted-foreground/80 font-semibold"
                    }`}
                  >
                    {data[idx]?.month}
                  </text>

                  {/* Invisible wide hit-area — hovering anywhere in this month's column triggers the tooltip */}
                  <rect
                    x={p.x - columnWidth / 2}
                    y={0}
                    width={columnWidth}
                    height={chartHeight}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(idx)}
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
