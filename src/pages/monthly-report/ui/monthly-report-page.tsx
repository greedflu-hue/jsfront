import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchMonthlyReport, type MonthlyReportMonth } from "@/shared/api/monthly-report"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { useBrandName, useBrandCodes } from "@/shared/model/brands"
import { Skeleton } from "@/shared/ui/skeleton"
import { ChartSkeleton } from "@/shared/ui/chart-skeleton"
import { DEFAULT_COLUMNS } from "../model/columns"
import { currentYear, formatMonthLabel, formatMonthShort, inYear, yearEndMonth } from "../model/months"
import { MonthlyBreakdownTable } from "./monthly-breakdown-table"
import { GmvTrendChart, type GmvTrendPoint } from "./gmv-trend-chart"
import { CustomizeColumnsPopover } from "./customize-columns-popover"
import { BrandMonthlyPerformanceView } from "./brand-monthly-performance-view"
import { YearSelect } from "./year-select"
import { FadeIn } from "@/shared/ui/fade-in"

export function MonthlyReportPage() {
  const brandName = useBrandName()
  const [viewMode, setViewMode] = React.useState<"table" | "performance">("table")
  // Set when Performance is opened from a table row — that month is highlighted in the chart.
  const [focusMonth, setFocusMonth] = React.useState<string | null>(null)
  const openPerformance = (periodMonth: string | null) => {
    setFocusMonth(periodMonth)
    setViewMode("performance")
  }
  // Brands come from GET /brands; until the user picks one, show the first.
  const brandOptions = useBrandCodes(true)
  const [pickedBrand, setSelectedBrand] = React.useState<string | null>(null)
  const selectedBrand = pickedBrand ?? brandOptions[0] ?? ""
  const [year, setYear] = React.useState(currentYear)
  const endMonth = yearEndMonth(year)
  const [visibleColumnIds, setVisibleColumnIds] = React.useState<string[]>(DEFAULT_COLUMNS)

  const handleToggleColumn = (columnId: string) => {
    setVisibleColumnIds((prev) =>
      prev.includes(columnId) ? prev.filter((id) => id !== columnId) : [...prev, columnId]
    )
  }

  const { data, isLoading: isReportLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["monthly-report", selectedBrand, endMonth],
    queryFn: () => fetchMonthlyReport({ brand: selectedBrand, endMonth }),
    enabled: selectedBrand !== "",
    // Switching brand or year keeps the last report on screen (dimmed)
    // instead of dropping back to skeletons while the new one loads.
    placeholderData: keepPreviousData,
  })
  const isLoading = selectedBrand === "" || isReportLoading
  // While the previous report stands in, filter it by its own year (the
  // window's last month) — the newly picked year would leave it empty.
  const shownYear = isPlaceholderData ? (data?.months.at(-1)?.periodMonth.slice(0, 4) ?? year) : year
  const staleDim = `transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`

  // Oldest first, as the API sends it — table rows read top→bottom in the
  // same order as the GMV chart below reads left→right.
  // For the current year the 12-month window starts last year — keep just this year's months.
  const months = React.useMemo(
    () => (data?.months ?? []).filter((m) => inYear(m.periodMonth, shownYear)),
    [data, shownYear]
  )
  const gmvTrend: GmvTrendPoint[] = months.map((m) => ({
    month: formatMonthShort(m.periodMonth),
    fullLabel: formatMonthLabel(m.periodMonth),
    value: m.overallSales,
    displayValue: formatBahtCompact(m.overallSales),
  }))

  // Index-aligned with data.months (not with the filtered `months` above),
  // so filter by the same inYear test against data.months — keeps
  // previousYearMonths[i] lined up with months[i] after both are filtered.
  const previousYearMonths: MonthlyReportMonth[] = React.useMemo(() => {
    const allMonths = data?.months ?? []
    const allPrevYear = data?.previousYearMonths ?? []
    return allMonths
      .map((m, i) => (inYear(m.periodMonth, shownYear) ? allPrevYear[i] : null))
      .filter((m): m is MonthlyReportMonth => m != null)
  }, [data, shownYear])

  const gmvTrendPrevYear: GmvTrendPoint[] | undefined =
    previousYearMonths.length === months.length
      ? previousYearMonths.map((m) => ({
          month: formatMonthShort(m.periodMonth),
          fullLabel: formatMonthLabel(m.periodMonth),
          value: m.overallSales,
          displayValue: formatBahtCompact(m.overallSales),
        }))
      : undefined

  if (viewMode === "performance") {
    return (
      <FadeIn key="detail">
        <BrandMonthlyPerformanceView
          brand={selectedBrand}
          brandOptions={brandOptions}
          months={months}
          isLoading={isLoading}
          isStale={isPlaceholderData}
          dataKey={`${data?.brand ?? ""}-${shownYear}`}
          error={error}
          onRetry={() => refetch()}
          year={year}
          onYearChange={setYear}
          focusMonth={focusMonth}
          onBack={() => setViewMode("table")}
          onBrandChange={setSelectedBrand}
        />
      </FadeIn>
    )
  }

  return (
    <div key="overview" className="flex flex-col gap-6 p-4 md:p-8 animate-in fade-in duration-300 motion-reduce:animate-none">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            {brandName(selectedBrand)} — Monthly
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Detailed monthly summary
            {months.length > 0 && (
              <>
                {" "}
                · {formatMonthLabel(months[0].periodMonth)} – {formatMonthLabel(months[months.length - 1].periodMonth)}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CustomizeColumnsPopover
            visibleColumnIds={visibleColumnIds}
            onToggleColumn={handleToggleColumn}
            onSetColumns={setVisibleColumnIds}
          />

          <Select
            value={selectedBrand}
            onValueChange={(val) => val && setSelectedBrand(val)}
          >
            <SelectTrigger className="h-9 min-w-[90px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>{(val: string) => `Brand: ${brandName(val)}`}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[110px]">
              {brandOptions.map((b) => (
                <SelectItem key={b} value={b}>
                  {brandName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <YearSelect value={year} onChange={setYear} />

          <button
            type="button"
            onClick={() => openPerformance(null)}
            className="flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
          >
            Performance
          </button>
        </div>
      </div>

      <div className={`flex flex-col gap-6 ${staleDim}`}>
      <MonthlyBreakdownTable
        months={months}
        visibleColumnIds={visibleColumnIds}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        onMonthClick={openPerformance}
      />

      {isLoading ? (
        <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-2 h-3 w-28" />
          <ChartSkeleton plotClassName="h-52" />
        </div>
      ) : (
        !error && months.length > 0 && <GmvTrendChart data={gmvTrend} previousYearData={gmvTrendPrevYear} />
      )}
      </div>
    </div>
  )
}
