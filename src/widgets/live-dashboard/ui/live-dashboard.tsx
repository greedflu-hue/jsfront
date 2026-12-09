import * as React from "react"
import { brandTheme, brandBadgeLabel } from "@/shared/lib/brand-theme"
import { formatCurrency } from "@/shared/lib/format-currency"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { DateRangeCompareFilter } from "@/shared/ui/date-range-compare-filter"
import { CompareSummaryBar, DiffBadge } from "@/shared/ui/compare-summary-bar"
import { COMPARE_OFF, isInRange, resolveCompareRange, type CompareValue } from "@/shared/lib/date-compare"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import { Skeleton } from "@/shared/ui/skeleton"
import { ChartSkeleton } from "@/shared/ui/chart-skeleton"
import { ChartReveal } from "@/shared/ui/chart-reveal"
import { useBrandName } from "@/shared/model/brands"

/**
 * The only session fields the dashboard reads — Official Live's LiveSession
 * and Affiliate Live's AffiliateSession both already satisfy this.
 */
export interface LiveDashboardSession {
  brand: string
  status: string
  rawRevenue?: number
  /** "YYYY-MM-DD" */
  fullDate?: string
}

const EMPTY_DATE_RANGE: DateRangeFilterValue = { startDate: "", endDate: "" }

interface BrandSummary {
  brand: string
  sessions: number
  completed: number
  cancelled: number
  revenue: number
}

interface RevenueTrendPoint {
  month: string
  revenue: number
}

function inDateRange(session: LiveDashboardSession, range: DateRangeFilterValue): boolean {
  if (!session.fullDate) return true
  if (range.startDate && session.fullDate < range.startDate) return false
  if (range.endDate && session.fullDate > range.endDate) return false
  return true
}

// A Scheduled session with no startedAt yet maps to "1970-01-01" (new
// Date(null) is the Unix epoch, not an Invalid Date) — a real, non-empty
// fullDate that isn't an actual date. Bucketing that into the trend chart
// produces a bogus "Jan 70" point, so it's excluded from date math here.
function hasKnownDate(session: LiveDashboardSession): boolean {
  return !!session.fullDate && session.fullDate >= "1971-01-01"
}

function buildBrandSummaries(sessions: LiveDashboardSession[]): BrandSummary[] {
  const byBrand = new Map<string, LiveDashboardSession[]>()
  for (const s of sessions) {
    const list = byBrand.get(s.brand) ?? []
    list.push(s)
    byBrand.set(s.brand, list)
  }
  return Array.from(byBrand.entries()).map(([brand, items]) => ({
    brand,
    sessions: items.length,
    completed: items.filter((s) => s.status === "Completed").length,
    cancelled: items.filter((s) => s.status === "Cancelled").length,
    revenue: items.reduce((sum, s) => sum + (s.rawRevenue ?? 0), 0),
  }))
}

// Chronological month buckets ("2026-01" -> "Jan 26") built from each
// session's own fullDate — real sessions can span multiple years, so the
// label needs the year too or e.g. every August ever logged collapses
// into one "Aug" point.
function buildRevenueTrend(sessions: LiveDashboardSession[]): RevenueTrendPoint[] {
  const byMonth = new Map<string, number>()
  for (const s of sessions) {
    if (!hasKnownDate(s)) continue
    const key = s.fullDate!.slice(0, 7)
    byMonth.set(key, (byMonth.get(key) ?? 0) + (s.rawRevenue ?? 0))
  }
  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, revenue]) => ({
      month: new Date(`${key}-01T00:00:00`).toLocaleDateString("en", {
        month: "short",
        year: "2-digit",
      }),
      revenue,
    }))
}

function BrandCard({
  brand,
  sessions,
  completed,
  cancelled,
  revenue,
  compare,
  isSelected,
  onClick,
}: {
  brand: string
  sessions: number
  completed: number
  cancelled: number
  revenue: number
  /** The same brand's figures over the Compare range — undefined while Compare is off. */
  compare?: { sessions: number; revenue: number }
  isSelected: boolean
  onClick: () => void
}) {
  const brandName = useBrandName()
  const theme = brandTheme(brand)
  const completionPct = sessions > 0 ? Math.round((completed / sessions) * 100) : 0

  return (
    <div
      onClick={onClick}
      title={isSelected ? "Click to clear filter" : `Filter to ${brandName(brand)}`}
      className={`flex cursor-pointer flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${
        isSelected
          ? "border-primary/50 ring-2 ring-primary/20"
          : "border-border hover:border-primary/20"
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold text-white shadow-xs ${theme.badge}`}
        >
          {brandBadgeLabel(brand)}
        </span>
        <div>
          <div className="font-bold text-foreground">{brandName(brand)}</div>
          <div className="text-[11px] text-muted-foreground">
            {sessions} session{sessions === 1 ? "" : "s"}
            {compare && <DiffBadge className="ml-1.5" current={sessions} compare={compare.sessions} />}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={`rounded-lg border-l-4 px-3 py-2 ${theme.bg} ${theme.bar}`}>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Revenue
          </div>
          <div className="mt-0.5 text-sm font-bold text-foreground">
            ฿{formatCurrency(revenue)}
          </div>
          {compare && <DiffBadge className="block" current={revenue} compare={compare.revenue} />}
        </div>
        <div className={`rounded-lg border-l-4 px-3 py-2 ${theme.bg} ${theme.bar}`}>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Cancelled
          </div>
          <div className="mt-0.5 text-sm font-bold text-foreground">{cancelled}</div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
          <span>Completed</span>
          <span className="text-foreground">
            {completed}/{sessions} ({completionPct}%)
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full ${theme.badge}`}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function RevenueTrendChart({ data, title }: { data: RevenueTrendPoint[]; title: string }) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <div className="mt-4 flex h-[200px] items-center justify-center text-xs text-muted-foreground">
          No data for the selected date range
        </div>
      </div>
    )
  }

  const values = data.map((d) => d.revenue)
  const minVal = Math.min(...values) * 0.85
  const maxVal = Math.max(...values) * 1.1

  const chartHeight = 260
  const chartWidth = 900
  const plotBottom = chartHeight - 40

  const formatYAxisTick = (val: number) => {
    if (val >= 1_000_000) return `฿${(val / 1_000_000).toFixed(1)}M`
    if (val >= 1_000) return `฿${Math.round(val / 1_000)}K`
    return `฿${Math.round(val)}`
  }

  const yTicks = [1.0, 0.66, 0.33, 0.0].map((ratio) => {
    const val = minVal + (maxVal - minVal) * ratio
    return { y: chartHeight - ratio * (plotBottom - 20) - 40, label: formatYAxisTick(val) }
  })

  const points = data.map((pt, idx) => {
    const x = (idx / (data.length - 1 || 1)) * (chartWidth - 100) + 70
    const y =
      chartHeight - ((pt.revenue - minVal) / (maxVal - minVal || 1)) * (plotBottom - 20) - 40
    return { x, y, pt }
  })

  const pathD = points.reduce((acc, p, idx) => `${acc} ${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`, "")
  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1]!.x} ${plotBottom} L ${points[0]!.x} ${plotBottom} Z`
      : ""

  const columnWidth = points.length > 1 ? points[1]!.x - points[0]!.x : chartWidth - 100

  return (
    <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
      <h3 className="text-sm font-bold text-foreground">{title}</h3>

      <div className="relative mt-4 w-full">
        {hoveredIdx !== null && (
          <div
            className="pointer-events-none absolute -top-11 z-20 flex -translate-x-1/2 flex-col items-center rounded-xl border border-border bg-popover/95 px-3.5 py-1.5 text-xs shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
            style={{ left: `${(points[hoveredIdx]!.x / chartWidth) * 100}%` }}
          >
            <span className="font-bold text-foreground">{points[hoveredIdx]!.pt.month}</span>
            <span className="mt-0.5 font-bold text-primary">
              ฿{formatCurrency(points[hoveredIdx]!.pt.revenue)}
            </span>
          </div>
        )}

        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full overflow-visible">
          <defs>
            <linearGradient id="live-revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1="60"
                y1={tick.y}
                x2={chartWidth - 10}
                y2={tick.y}
                className="stroke-border/40"
                strokeWidth="1"
                strokeDasharray={i === yTicks.length - 1 ? undefined : "3 3"}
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

          <ChartReveal key={pathD} width={chartWidth} height={chartHeight}>
            <path d={areaD} fill="url(#live-revenue-fill)" />
            <path
              d={pathD}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((p, idx) => {
              const isHovered = hoveredIdx === idx
              return (
                <g key={p.pt.month} className="cursor-pointer">
                  {isHovered && (
                    <line
                      x1={p.x}
                      y1="10"
                      x2={p.x}
                      y2={plotBottom}
                      className="stroke-primary/40"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? "5.5" : "4"}
                    fill="#3b82f6"
                    className="stroke-background transition-all duration-150"
                    strokeWidth="1.5"
                  />
                  <text
                    x={p.x}
                    y={chartHeight - 12}
                    textAnchor="middle"
                    className={`text-[12px] select-none transition-colors ${
                      isHovered ? "fill-primary font-bold" : "fill-muted-foreground/80 font-semibold"
                    }`}
                  >
                    {p.pt.month}
                  </text>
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

/**
 * Card-per-brand + trend-graph overview, built from the same real sessions
 * as the page's table view (Official Live, Affiliate Live).
 */
/** Same footprint as BrandCard (badge + name, two stat tiles, completion bar). */
function BrandCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border/80 bg-card p-5 shadow-xs">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-xl" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-[52px] rounded-lg" />
        <Skeleton className="h-[52px] rounded-lg" />
      </div>
      <div>
        <div className="flex justify-between">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="mt-1.5 h-1.5 w-full rounded-full" />
      </div>
    </div>
  )
}

export function LiveDashboard({
  sessions,
  isLoading = false,
}: {
  sessions: LiveDashboardSession[]
  /** The page's sessions query is still on its first load — show card/chart placeholders instead of an empty state. */
  isLoading?: boolean
}) {
  const [selectedBrand, setSelectedBrand] = React.useState<string>("All")
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>(EMPTY_DATE_RANGE)
  const [compare, setCompare] = React.useState<CompareValue>(COMPARE_OFF)
  const compareRange = React.useMemo(() => resolveCompareRange(dateRange, compare), [dateRange, compare])

  // Brand pill options come from the full, unfiltered session list so the
  // set of brands stays stable as the date range changes.
  const brandOptions = React.useMemo(() => {
    const names = new Set(sessions.map((s) => s.brand))
    return ["All", ...Array.from(names).sort()]
  }, [sessions])

  const sessionsInRange = React.useMemo(
    () => sessions.filter((s) => inDateRange(s, dateRange)),
    [sessions, dateRange]
  )

  const summaries = React.useMemo(() => buildBrandSummaries(sessionsInRange), [sessionsInRange])

  // Compare side is client-side here too — the same session list, cut to
  // the compare range instead. Undated sessions only count toward the
  // primary range (inDateRange keeps them), never toward a compare range.
  const compareSummaries = React.useMemo(() => {
    if (!compareRange) return null
    const inCompare = sessions.filter((s) => hasKnownDate(s) && isInRange(s.fullDate, compareRange))
    return new Map(buildBrandSummaries(inCompare).map((c) => [c.brand, c]))
  }, [sessions, compareRange])
  const sumOf = (list: BrandSummary[], key: "sessions" | "completed" | "revenue") =>
    list.reduce((s, c) => s + c[key], 0)
  const scopedSummaries = (list: BrandSummary[]) =>
    selectedBrand === "All" ? list : list.filter((c) => c.brand === selectedBrand)
  const compareScoped = compareSummaries ? scopedSummaries(Array.from(compareSummaries.values())) : []
  const visibleCards =
    selectedBrand === "All" ? summaries : summaries.filter((c) => c.brand === selectedBrand)

  // Clicking a card toggles it — there's no "All" card to click back to,
  // so clicking the already-selected brand's own card clears the filter
  // instead of being a no-op.
  const handleCardClick = (brand: string) => {
    setSelectedBrand((prev) => (prev === brand ? "All" : brand))
  }

  const trendData = React.useMemo(() => {
    const scoped =
      selectedBrand === "All"
        ? sessionsInRange
        : sessionsInRange.filter((s) => s.brand === selectedBrand)
    return buildRevenueTrend(scoped)
  }, [sessionsInRange, selectedBrand])
  const trendTitle = selectedBrand === "All" ? "Revenue Trend" : `Revenue Trend — ${selectedBrand}`

  return (
    <div className="flex flex-col gap-6">
      {/* Brand + Date Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {brandOptions.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setSelectedBrand(b)}
              className={`flex h-8 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
                selectedBrand === b
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted/50"
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <DateRangeCompareFilter
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          compare={compare}
          onCompareChange={setCompare}
        />
      </div>

      {compareRange && (
        <CompareSummaryBar
          range={dateRange}
          compareRange={compareRange}
          mode={compare.mode}
          metrics={[
            { label: "Sessions", current: sumOf(visibleCards, "sessions"), compare: sumOf(compareScoped, "sessions"), format: (v) => v.toLocaleString() },
            { label: "Completed", current: sumOf(visibleCards, "completed"), compare: sumOf(compareScoped, "completed"), format: (v) => v.toLocaleString() },
            { label: "Revenue", current: sumOf(visibleCards, "revenue"), compare: sumOf(compareScoped, "revenue"), format: formatBahtCompact },
          ]}
        />
      )}

      {isLoading ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <BrandCardSkeleton key={i} />
            ))}
          </div>
          <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
            <Skeleton className="h-4 w-32" />
            <ChartSkeleton plotClassName="h-[200px]" />
          </div>
        </>
      ) : (
      <>
      {visibleCards.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => (
            <BrandCard
              key={card.brand}
              {...card}
              compare={
                compareSummaries
                  ? {
                      sessions: compareSummaries.get(card.brand)?.sessions ?? 0,
                      revenue: compareSummaries.get(card.brand)?.revenue ?? 0,
                    }
                  : undefined
              }
              isSelected={selectedBrand === card.brand}
              onClick={() => handleCardClick(card.brand)}
            />
          ))}
        </div>
      ) : (
        <div className="flex h-[120px] items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
          No sessions match the selected filters
        </div>
      )}

      <RevenueTrendChart data={trendData} title={trendTitle} />
      </>
      )}
    </div>
  )
}
