import * as React from "react"
import { ChevronLeft, RotateCcw } from "lucide-react"
import { ChartSkeleton } from "@/shared/ui/chart-skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import type { MonthlyReportMetricKey, MonthlyReportMonth } from "@/shared/api/monthly-report"
import { formatBahtCompact, formatBahtFull } from "@/shared/lib/format-baht"
import { useBrandName } from "@/shared/model/brands"
import { formatMonthLabel, formatMonthShort } from "../model/months"
import { YearSelect } from "./year-select"
import { ErrorState } from "@/shared/ui/error-state"
import { ChartReveal } from "@/shared/ui/chart-reveal"

type MetricGroup = "sales" | "live" | "roas"

// Grouped Sales / Live / ROAS, each group shown under its own heading.
// `cardLabel` drops the prefix the heading already says (ROAS cards read
// "Lazada", not "ROAS Lazada"); the chart legend and tooltip keep `label`.
const MONTHLY_METRICS: {
  id: MonthlyReportMetricKey
  label: string
  cardLabel?: string
  group: MetricGroup
  unit: string
  isCurrency: boolean
  color: string
}[] = [
  { id: "overallSales", label: "Overall Sales", group: "sales", unit: "฿", isCurrency: true, color: "#3b82f6" },
  { id: "shopeeSales", label: "Shopee Sales", group: "sales", unit: "฿", isCurrency: true, color: "#f97316" },
  { id: "lazadaSales", label: "Lazada Sales", group: "sales", unit: "฿", isCurrency: true, color: "#8b5cf6" },
  { id: "tiktokSales", label: "TikTok Sales", group: "sales", unit: "฿", isCurrency: true, color: "#06b6d4" },
  { id: "officialLive", label: "Official Live Sales", group: "live", unit: "฿", isCurrency: true, color: "#84cc16" },
  { id: "unpaidAffiliate", label: "[Un-Paid] Affiliate Live Sales", group: "live", unit: "฿", isCurrency: true, color: "#d97706" },
  { id: "paidAffiliate", label: "[Paid] Affiliate Live Sales", group: "live", unit: "฿", isCurrency: true, color: "#a855f7" },
  { id: "roasLazada", label: "ROAS Lazada", cardLabel: "Lazada", group: "roas", unit: "x", isCurrency: false, color: "#ec4899" },
  { id: "roasShopee", label: "ROAS Shopee", cardLabel: "Shopee", group: "roas", unit: "x", isCurrency: false, color: "#f59e0b" },
  { id: "roasMeta", label: "ROAS Meta", cardLabel: "Meta", group: "roas", unit: "x", isCurrency: false, color: "#6366f1" },
  { id: "roasTiktok", label: "ROAS TikTok", cardLabel: "TikTok", group: "roas", unit: "x", isCurrency: false, color: "#e11d48" },
]

const metricsIn = (group: MetricGroup) => MONTHLY_METRICS.filter((m) => m.group === group)

const DEFAULT_METRICS: MonthlyReportMetricKey[] = ["overallSales"]

const METRIC_GROUPS: { id: MetricGroup; label: string }[] = [
  { id: "sales", label: "Sales" },
  { id: "live", label: "Live" },
  { id: "roas", label: "ROAS" },
]

interface BrandMonthlyPerformanceViewProps {
  /** Brand code, e.g. "RDL". */
  brand: string
  brandOptions: string[]
  /** From GET /monthly-report, oldest first — fetched by the page so both views share it. */
  months: MonthlyReportMonth[]
  isLoading: boolean
  /** Showing the previous brand/year's months while the new ones load — dimmed. */
  isStale: boolean
  /** Which brand/year `months` actually is — keys the chart's reveal so it replays on new data, not on the click. */
  dataKey: string
  onRetry?: () => void
  error: unknown
  /** Calendar year shown, e.g. "2026". */
  year: string
  onYearChange: (year: string) => void
  /** periodMonth picked from the table — highlighted in the chart, its values shown until the user hovers elsewhere. */
  focusMonth?: string | null
  onBack: () => void
  onBrandChange?: (brand: string) => void
}

export function BrandMonthlyPerformanceView({
  brand,
  brandOptions,
  months,
  isLoading,
  isStale,
  dataKey,
  onRetry,
  error,
  year,
  onYearChange,
  focusMonth,
  onBack,
  onBrandChange,
}: BrandMonthlyPerformanceViewProps) {
  const brandName = useBrandName()
  const [selectedMetrics, setSelectedMetrics] = React.useState<MonthlyReportMetricKey[]>(DEFAULT_METRICS)
  const isDefaultSelection =
    selectedMetrics.length === DEFAULT_METRICS.length && DEFAULT_METRICS.every((id) => selectedMetrics.includes(id))
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)
  // -1 when the month isn't in this year's data (e.g. after switching year).
  const focusIdx = focusMonth ? months.findIndex((m) => m.periodMonth === focusMonth) : -1
  // Hover wins; otherwise keep the focused month's tooltip up.
  const activeIdx = hoveredIdx ?? (focusIdx >= 0 ? focusIdx : null)

  const handleToggleMetric = (metricId: MonthlyReportMetricKey) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId)
        ? prev.filter((id) => id !== metricId)
        : [...prev, metricId]
    )
  }

  const activeMetrics = MONTHLY_METRICS.filter((m) => selectedMetrics.includes(m.id))

  const monthLabels = months.map((m) => formatMonthShort(m.periodMonth))
  const seriesOf = (m: (typeof MONTHLY_METRICS)[number]) => months.map((month) => month[m.id] ?? 0)
  const xStep = (chartWidth: number) => (chartWidth - 95) / Math.max(monthLabels.length - 1, 1)

  const allValues = activeMetrics.flatMap(seriesOf)
  const peak = allValues.length > 0 ? Math.max(...allValues) : 0
  const maxVal = peak > 0 ? peak * 1.15 : 1
  // From 0 so empty months sit on the axis rather than mid-chart.
  const minVal = 0

  const chartHeight = 250
  const chartWidth = 900

  const formatTooltipVal = (m: (typeof MONTHLY_METRICS)[0], v: number) => {
    if (m.isCurrency) return formatBahtFull(v)
    return `${v.toFixed(2)}${m.unit}`
  }

  const formatYAxisTick = (val: number) => {
    const primaryMetric = activeMetrics[0]
    if (!primaryMetric) return `${val.toFixed(1)}`
    if (primaryMetric.isCurrency) return formatBahtCompact(val)
    return `${val.toFixed(1)}${primaryMetric.unit || "x"}`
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

  const renderMetricCard = (metric: (typeof MONTHLY_METRICS)[number]) => {
    const isSelected = selectedMetrics.includes(metric.id)

    return (
      <button
        key={metric.id}
        type="button"
        onClick={() => handleToggleMetric(metric.id)}
        title={metric.label}
        className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap transition-all duration-200 active:scale-[0.98] ${
          isSelected
            ? "border-foreground/30 bg-card text-foreground font-bold shadow-xs ring-2 ring-primary/40"
            : "border-border bg-card text-foreground/85 font-medium hover:border-foreground/30 hover:bg-muted/50"
        }`}
      >
        {isSelected && (
          <span className="size-2 shrink-0 rounded-full shadow-xs" style={{ backgroundColor: metric.color }} />
        )}
        <span className="translate-y-px">{metric.cardLabel ?? metric.label}</span>
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Top Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <button
          type="button"
          onClick={onBack}
          className="flex cursor-pointer items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-3.5" />
          <span>Monthly Report</span>
        </button>
        <span>/</span>
        <span className={focusIdx >= 0 ? "" : "font-bold text-foreground"}>{brandName(brand)}</span>
        {focusIdx >= 0 && (
          <>
            <span>/</span>
            <span className="font-bold text-foreground">{formatMonthLabel(months[focusIdx].periodMonth)}</span>
          </>
        )}
      </div>

      {/* Header aligned horizontally */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            {brandName(brand)} - Monthly
          </h1>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Brand Selector */}
          <Select
            value={brand}
            onValueChange={(val) => val && onBrandChange?.(val)}
          >
            <SelectTrigger className="h-9 min-w-[90px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>{(val: string) => <span>{brandName(val)}</span>}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[110px]">
              {brandOptions.map((b) => (
                <SelectItem key={b} value={b}>
                  {brandName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <YearSelect value={year} onChange={onYearChange} />
        </div>
      </div>

      {/* Metric toggles — one row of chips per group */}
      <div className="flex flex-col gap-2.5">
        {METRIC_GROUPS.map((g) => (
          <div key={g.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <div className="w-12 shrink-0 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {g.label}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {metricsIn(g.id).map(renderMetricCard)}
              {g.id === "roas" && !isDefaultSelection && (
                <button
                  type="button"
                  onClick={() => setSelectedMetrics(DEFAULT_METRICS)}
                  title="Back to Overall Sales Only"
                  className="ml-1 flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                  <span className="translate-y-px">Reset</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Multi-Line SVG Chart Section */}
      <div
        className={`rounded-xl border border-border/80 bg-card p-6 shadow-xs transition-opacity motion-reduce:transition-none ${isStale ? "opacity-60" : ""}`}
      >
        {activeMetrics.length > 0 ? (
          <div>
            {/* Chart Top Bar with Active Series Badges */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
              <div className="flex flex-wrap items-center gap-3">
                {activeMetrics.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 text-xs font-semibold"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-foreground">{m.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {isLoading ? (
              <ChartSkeleton />
            ) : error ? (
              <ErrorState
                className="h-56"
                error={error}
                fallback="Failed to load the monthly report"
                onRetry={onRetry}
              />
            ) : months.length === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-muted-foreground">
                No Monthly Data for This Brand
              </div>
            ) : (
            <div className="relative mt-2 w-full">
              {/* Tooltip on hover */}
              {activeIdx !== null && (
                <div
                  className="pointer-events-none absolute -top-12 z-20 flex flex-col items-center rounded-xl border border-border bg-popover/95 px-3.5 py-2 shadow-xl backdrop-blur-md transition-all text-xs animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
                  style={{
                    left: `${((activeIdx * xStep(chartWidth) + 70) / chartWidth) * 100}%`,
                    // keep the card inside the chart at the first / last points
                    transform: `translateX(${
                      activeIdx === 0
                        ? "-12px"
                        : activeIdx === months.length - 1
                          ? "calc(-100% + 12px)"
                          : "-50%"
                    })`,
                  }}
                >
                  <span className="font-bold text-foreground">
                    {formatMonthLabel(months[activeIdx]?.periodMonth ?? "")}
                  </span>
                  <div className="mt-1 flex flex-col items-start gap-1 text-[11px]">
                    {activeMetrics.map((m) => {
                      const val = seriesOf(m)[activeIdx] ?? 0
                      return (
                        <div key={m.id} className="flex items-center gap-1">
                          <span
                            className="size-1.5 rounded-full"
                            style={{ backgroundColor: m.color }}
                          />
                          <span className="whitespace-nowrap font-semibold text-foreground">
                            {formatTooltipVal(m, val)}
                          </span>
                        </div>
                      )
                    })}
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

                {/* Column behind the month picked from the table */}
                {focusIdx >= 0 && (
                  <rect
                    x={focusIdx * xStep(chartWidth) + 70 - Math.min(xStep(chartWidth), 60) / 2}
                    y="10"
                    width={Math.min(xStep(chartWidth), 60)}
                    height={chartHeight - 20}
                    rx="8"
                    className="fill-primary/10 animate-in fade-in duration-500 motion-reduce:animate-none"
                  />
                )}

                <ChartReveal key={`${dataKey}-${selectedMetrics.join()}`} width={chartWidth} height={chartHeight}>
                  {/* Vertical hover indicator */}
                  {hoveredIdx !== null && (
                    <line
                      x1={hoveredIdx * xStep(chartWidth) + 70}
                      y1="10"
                      x2={hoveredIdx * xStep(chartWidth) + 70}
                      y2={chartHeight - 40}
                      className="stroke-primary/50"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Render Each Active Metric Series */}
                  {activeMetrics.map((m) => {
                    const pts = seriesOf(m).map((val, idx) => {
                      const x = idx * xStep(chartWidth) + 70
                      const y = chartHeight - ((val - minVal) / (maxVal - minVal || 1)) * (chartHeight - 80) - 50
                      return { x, y, val, month: months[idx].periodMonth }
                    })

                    const path = pts.reduce(
                      (acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`,
                      ""
                    )

                    return (
                      <g key={m.id}>
                        <path
                          d={path}
                          fill="none"
                          stroke={m.color}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="transition-all duration-300"
                        />
                        {pts.map((p, idx) => {
                          const isHovered = activeIdx === idx
                          return (
                            <circle
                              key={p.month}
                              cx={p.x}
                              cy={p.y}
                              r={isHovered ? "5.5" : "4"}
                              fill={m.color}
                              className="stroke-background transition-all duration-150"
                              strokeWidth="1.5"
                            />
                          )
                        })}
                      </g>
                    )
                  })}

                  {/* Month Labels along x-axis (Exact 1:1 X Alignment) */}
                  {monthLabels.map((m, idx) => {
                    const x = idx * xStep(chartWidth) + 70
                    const isHovered = activeIdx === idx
                    return (
                      <text
                        key={idx}
                        x={x}
                        y={chartHeight - 12}
                        textAnchor="middle"
                        className={`text-[12px] select-none transition-colors ${
                          isHovered
                            ? "fill-primary font-bold"
                            : "fill-muted-foreground/80 font-semibold"
                        }`}
                      >
                        {m}
                      </text>
                    )
                  })}

                  {/* Invisible hover overlay zones for smooth hover detection */}
                  {monthLabels.map((_, idx) => {
                    const x = idx * xStep(chartWidth) + 70
                    const width = xStep(chartWidth)
                    return (
                      <rect
                        key={idx}
                        x={x - width / 2}
                        y="0"
                        width={width}
                        height={chartHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    )
                  })}
                </ChartReveal>
              </svg>
            </div>
            )}
          </div>
        ) : (
          /* Empty State when no button is selected */
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <span className="text-base font-bold text-muted-foreground">
              Choose One to View Chart
            </span>
            <p className="mt-1 text-xs text-muted-foreground/80">
              Select one or more metrics above to visualize monthly trends
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
