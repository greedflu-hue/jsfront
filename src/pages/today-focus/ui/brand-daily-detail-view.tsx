import * as React from "react"
import { ChevronLeft, RotateCcw } from "lucide-react"
import { Skeleton } from "@/shared/ui/skeleton"
import { ChartSkeleton } from "@/shared/ui/chart-skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { DatePickerField } from "@/shared/ui/date-picker-field"
import { getCurrentIsoDate } from "@/shared/lib/date-filter"
import { useBrandName, useBrandCodes } from "@/shared/model/brands"
import { formatBahtCompact, formatBahtFull } from "../model/format"
import type { TodayFocusSeriesKey } from "@/shared/api/today-focus"
import { useBrandDaily } from "../model/use-brand-daily"
import { ErrorState } from "@/shared/ui/error-state"
import { ChartReveal } from "@/shared/ui/chart-reveal"

type MetricGroup = "sales" | "live" | "roas"

// Grouped Sales / Live / ROAS, one row of chips per group — same layout
// as Monthly Report's brand view. `cardLabel` drops the prefix the group
// label already says (ROAS chips read "Lazada"); the chart legend and
// tooltip keep the full `label`.
type Metric = {
  id: TodayFocusSeriesKey
  label: string
  cardLabel?: string
  group: MetricGroup
  isCurrency: boolean
  color: string
}

const METRICS: Metric[] = [
  { id: "overallSales", label: "Overall Sales", group: "sales", isCurrency: true, color: "#3b82f6" },
  { id: "shopeeSales", label: "Shopee Sales", group: "sales", isCurrency: true, color: "#f97316" },
  { id: "lazadaSales", label: "Lazada Sales", group: "sales", isCurrency: true, color: "#8b5cf6" },
  { id: "tiktokSales", label: "TikTok Sales", group: "sales", isCurrency: true, color: "#0ea5e9" },
  { id: "officialLiveSales", label: "Official Live Sales", group: "live", isCurrency: true, color: "#06b6d4" },
  { id: "affiliateLiveSales", label: "Affiliate Live Sales", group: "live", isCurrency: true, color: "#14b8a6" },
  { id: "roasLazada", label: "ROAS Lazada", cardLabel: "Lazada", group: "roas", isCurrency: false, color: "#ec4899" },
  { id: "roasShopee", label: "ROAS Shopee", cardLabel: "Shopee", group: "roas", isCurrency: false, color: "#f59e0b" },
  { id: "roasMeta", label: "ROAS Meta", cardLabel: "Meta", group: "roas", isCurrency: false, color: "#6366f1" },
  { id: "roasTiktok", label: "ROAS TikTok", cardLabel: "TikTok", group: "roas", isCurrency: false, color: "#e11d48" },
]

const METRIC_GROUPS: { id: MetricGroup; label: string }[] = [
  { id: "sales", label: "Sales" },
  { id: "live", label: "Live" },
  { id: "roas", label: "ROAS" },
]

const DEFAULT_METRICS: TodayFocusSeriesKey[] = ["overallSales"]

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function dayLabel(iso: string): string {
  return `${Number(iso.slice(8, 10))} ${MONTH_ABBR[Number(iso.slice(5, 7)) - 1]}`
}

interface BrandDailyDetailViewProps {
  /** Brand code, e.g. "RDL". */
  brand: string
  onBack: () => void
  onBrandChange: (newBrand: string) => void
  backLabel?: string
  /** YYYY-MM-DD to open on — the chart runs from the 1st of its month up to it. Defaults to today. */
  initialDate?: string
}

export function BrandDailyDetailView({
  brand,
  onBack,
  onBrandChange,
  backLabel = "Today's Focus",
  initialDate,
}: BrandDailyDetailViewProps) {
  const brandName = useBrandName()
  const [selectedMetrics, setSelectedMetrics] = React.useState<TodayFocusSeriesKey[]>(DEFAULT_METRICS)
  const isDefaultSelection =
    selectedMetrics.length === DEFAULT_METRICS.length && DEFAULT_METRICS.every((id) => selectedMetrics.includes(id))
  const [date, setDate] = React.useState(initialDate || getCurrentIsoDate())
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)
  const [brandMenuOpened, setBrandMenuOpened] = React.useState(false)
  const brandOptions = useBrandCodes(brandMenuOpened)

  const { data, isLoading, isStale, dataKey, error, refetch } = useBrandDaily(brand, date)
  const staleDim = `transition-opacity motion-reduce:transition-none ${isStale ? "opacity-60" : ""}`

  const handleToggleMetric = (metricId: TodayFocusSeriesKey) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId) ? prev.filter((id) => id !== metricId) : [...prev, metricId]
    )
  }

  const activeMetrics = METRICS.filter((m) => selectedMetrics.includes(m.id))
  const seriesOf = (m: Metric) => data.series[m.id] ?? []

  const totalDays = data.days.length
  const allValues = activeMetrics.flatMap(seriesOf)
  // Starts from 0 so days with no sales sit on the axis, not mid-chart.
  const minVal = 0
  const maxVal = allValues.length > 0 && Math.max(...allValues) > 0 ? Math.max(...allValues) * 1.15 : 100

  const chartHeight = 220
  const chartWidth = 900
  const xOf = (idx: number) => (totalDays > 1 ? (idx / (totalDays - 1)) * (chartWidth - 95) + 70 : chartWidth / 2)
  const yOf = (val: number) => chartHeight - ((val - minVal) / (maxVal - minVal || 1)) * (chartHeight - 80) - 50
  const slotWidth = (chartWidth - 95) / Math.max(totalDays - 1, 1)

  const formatVal = (v: number, m: Metric) => (m.isCurrency ? formatBahtFull(v) : `${v.toFixed(1)}x`)

  // Ticks follow the first selected metric's unit, like before.
  const tickIsCurrency = activeMetrics[0]?.isCurrency ?? true
  const yTicks = [1, 0.66, 0.33, 0].map((ratio) => {
    const val = minVal + (maxVal - minVal) * ratio
    return { ratio, y: yOf(val), label: tickIsCurrency ? formatBahtCompact(val) : `${val.toFixed(1)}x` }
  })

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onBack}
            className="group -ml-1 flex w-fit cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>{backLabel}</span>
            <span className="text-muted-foreground/40">/</span>
            <span className="font-bold text-foreground">{brandName(brand)}</span>
          </button>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            {brandName(brand)} - Daily
          </h1>
          <p className="text-xs text-muted-foreground">
            {dayLabel(`${date.slice(0, 8)}01`)} – {dayLabel(date)} {date.slice(0, 4)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={brand}
            onValueChange={(val) => val && onBrandChange(val)}
            onOpenChange={(open) => open && setBrandMenuOpened(true)}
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

          <DatePickerField
            value={date}
            onChange={(v) => setDate(v || getCurrentIsoDate())}
            className="h-9 w-[160px] rounded-lg"
          />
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
              {METRICS.filter((m) => m.group === g.id).map((metric) => {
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
              })}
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

      {/* Chart */}
      <div className={`rounded-xl border border-border/80 bg-card p-6 shadow-xs ${staleDim}`}>
        {activeMetrics.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center">
            <span className="text-base font-bold text-muted-foreground">Choose One to View Chart</span>
            <p className="mt-1 text-xs text-muted-foreground/80">
              Select one or more metrics above to visualize daily trends
            </p>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-3 pb-4">
              {activeMetrics.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-2.5 py-1 text-xs font-semibold"
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: m.color }} />
                  <span className="text-foreground">{m.label}</span>
                </div>
              ))}
            </div>

            {error ? (
              <ErrorState
                className="h-56"
                error={error}
                fallback="Failed to load daily data"
                onRetry={() => refetch()}
              />
            ) : isLoading ? (
              <ChartSkeleton />
            ) : totalDays === 0 ? (
              <div className="flex h-56 items-center justify-center text-xs text-muted-foreground">
                No daily data for this month yet
              </div>
            ) : (
              <div className="relative mt-2 w-full">
                {hoveredIndex !== null && (
                  <div
                    className="pointer-events-none absolute -top-12 z-20 flex flex-col items-center rounded-xl border border-border bg-popover/95 px-3.5 py-2 shadow-xl backdrop-blur-md transition-all text-xs animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
                    style={{
                      left: `${(xOf(hoveredIndex) / chartWidth) * 100}%`,
                      // keep the card inside the chart at the first / last points
                      transform: `translateX(${
                        hoveredIndex === 0
                          ? "-12px"
                          : hoveredIndex === totalDays - 1
                            ? "calc(-100% + 12px)"
                            : "-50%"
                      })`,
                    }}
                  >
                    <span className="font-bold text-foreground">{dayLabel(data.days[hoveredIndex])}</span>
                    <div className="mt-1 flex flex-col items-start gap-1 text-[11px]">
                      {activeMetrics.map((m) => (
                        <div key={m.id} className="flex items-center gap-1">
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: m.color }} />
                          <span className="whitespace-nowrap font-semibold text-foreground">
                            {formatVal(seriesOf(m)[hoveredIndex] ?? 0, m)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full overflow-visible">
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

                  <ChartReveal key={`${dataKey}-${selectedMetrics.join()}`} width={chartWidth} height={chartHeight}>
                    {hoveredIndex !== null && (
                      <line
                        x1={xOf(hoveredIndex)}
                        y1="10"
                        x2={xOf(hoveredIndex)}
                        y2={chartHeight - 40}
                        className="stroke-primary/50"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                    )}

                    {activeMetrics.map((m) => {
                      const pts = seriesOf(m).map((val, idx) => ({ x: xOf(idx), y: yOf(val) }))
                      const path = pts.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "")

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
                          {pts.map((p, idx) => (
                            <circle
                              key={idx}
                              cx={p.x}
                              cy={p.y}
                              r={hoveredIndex === idx ? "5" : "3.5"}
                              fill={m.color}
                              className="stroke-background transition-all duration-150"
                              strokeWidth="1.5"
                            />
                          ))}
                        </g>
                      )
                    })}

                    {data.days.map((day, idx) => (
                      <text
                        key={day}
                        x={xOf(idx)}
                        y={chartHeight - 12}
                        textAnchor="middle"
                        className={`text-[11px] select-none transition-colors ${
                          hoveredIndex === idx ? "fill-primary font-bold" : "fill-muted-foreground/80 font-semibold"
                        }`}
                      >
                        {idx + 1}
                      </text>
                    ))}

                    {data.days.map((day, idx) => (
                      <rect
                        key={day}
                        x={xOf(idx) - slotWidth / 2}
                        y="0"
                        width={slotWidth}
                        height={chartHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIndex(idx)}
                        onMouseLeave={() => setHoveredIndex(null)}
                      />
                    ))}
                  </ChartReveal>
                </svg>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Events and promotions for the selected day */}
      <div className={`grid grid-cols-1 gap-6 md:grid-cols-2 ${staleDim}`}>
        <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
          <h3 className="text-base font-bold text-foreground">
            {date === getCurrentIsoDate() ? "Today's Event" : `Events · ${dayLabel(date)}`}
          </h3>
          {isLoading ? (
            <ListSkeleton />
          ) : data.events.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No Lives Scheduled This Day</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2.5 text-xs text-foreground/90">
              {data.events.map((line, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
          <h3 className="text-base font-bold text-foreground">
            {date === getCurrentIsoDate() ? "Promotion of the Day" : `Promotions · ${dayLabel(date)}`}
          </h3>
          {isLoading ? (
            <ListSkeleton />
          ) : data.promotions.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No Promotions Running This Day</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2.5 text-xs text-foreground/90">
              {data.promotions.map((line, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function ListSkeleton() {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {["w-3/4", "w-1/2"].map((w) => (
        <li key={w} className="flex items-center gap-2">
          <Skeleton className="size-1.5 shrink-0 rounded-full" />
          <Skeleton className={`h-3 ${w}`} />
        </li>
      ))}
    </ul>
  )
}
