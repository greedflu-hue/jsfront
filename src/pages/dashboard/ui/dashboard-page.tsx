import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ArrowLeftRight } from "lucide-react"
import { KpiSummaryRow } from "@/widgets/kpi-summary-row"
import { BrandDailyDetailView } from "@/pages/today-focus"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { formatDisplayDate } from "@/shared/lib/iso-date"
import { fetchDashboardOverview } from "@/shared/api/dashboard-overview"
import { SalesChannelTable } from "./sales-channel-table"
import { DateRangeCompareFilter } from "@/shared/ui/date-range-compare-filter"
import { COMPARE_MODE_OPTIONS, COMPARE_OFF, type CompareValue } from "@/shared/lib/date-compare"
import { FadeIn } from "@/shared/ui/fade-in"
import { useKpiTrends } from "../model/use-kpi-trends"

export function DashboardPage() {
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>({
    startDate: "",
    endDate: "",
  })
  const [compare, setCompare] = React.useState<CompareValue>(COMPARE_OFF)
  const [selectedDetailBrand, setSelectedDetailBrand] = React.useState<string | null>(null)

  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: [
      "dashboard-overview",
      dateRange.startDate,
      dateRange.endDate,
      compare.mode,
      compare.mode === "custom" ? compare.customStartDate : null,
      compare.mode === "custom" ? compare.customEndDate : null,
    ],
    queryFn: () =>
      fetchDashboardOverview({
        startDate: dateRange.startDate || undefined,
        endDate: dateRange.endDate || undefined,
        compareMode: compare.mode ?? undefined,
        compareStartDate: compare.mode === "custom" ? compare.customStartDate : undefined,
        compareEndDate: compare.mode === "custom" ? compare.customEndDate : undefined,
      }),
    // A new range keeps the last one's numbers on screen (dimmed below)
    // instead of dropping back to skeletons while it loads.
    placeholderData: keepPreviousData,
  })

  const { data: trends } = useKpiTrends(data?.startDate, data?.endDate)

  if (selectedDetailBrand !== null) {
    return (
      <FadeIn key="detail">
        <BrandDailyDetailView
          brand={selectedDetailBrand}
          onBack={() => setSelectedDetailBrand(null)}
          onBrandChange={setSelectedDetailBrand}
          backLabel="Dashboard"
        />
      </FadeIn>
    )
  }

  return (
    <div key="overview" className="flex flex-col gap-6 p-4 md:p-8 animate-in fade-in duration-300 motion-reduce:animate-none">
      {/* Header section with page title & top-level filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Dashboard
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor real-time sales, ad spends, and channel performance
          </p>
        </div>

        {/* Top Controls: combined Date Range + Compare Filter */}
        <div className="flex items-center gap-2.5">
          <DateRangeCompareFilter
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            compare={compare}
            onCompareChange={setCompare}
            allowCompareWithoutRange
          />
        </div>
      </div>

      <div
        className={`flex flex-col gap-6 transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}
      >
      {/* Banner: the actual resolved dates being compared — the trigger button
          only shows the mode name ("vs Previous Period"), not the dates
          that mode resolved to, which is easy to lose track of. */}
      {data?.compare && (
        <div className="flex w-fit items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3.5 py-2 text-xs font-semibold text-primary">
          <ArrowLeftRight className="size-3.5 shrink-0" />
          <span>
            Comparing {formatDisplayDate(data.startDate)} – {formatDisplayDate(data.endDate)} vs{" "}
            {formatDisplayDate(data.compare.startDate)} – {formatDisplayDate(data.compare.endDate)}
            {(() => {
              const modeLabel = COMPARE_MODE_OPTIONS.find((o) => o.value === compare.mode)?.label
              return modeLabel ? ` (${modeLabel})` : ""
            })()}
          </span>
        </div>
      )}

      {/* KPI Summary Cards */}
      <KpiSummaryRow
        total={data?.total ?? null}
        brands={data?.brands ?? []}
        compareTotal={data?.compare?.total ?? null}
        trends={trends ?? null}
        roasReference={data?.compare ? data.compare.total.adsRoas : (data?.previousPeriodRoas ?? null)}
        isLoading={isLoading}
      />

      {/* Main Revenue & Sales Channel Breakdown Table */}
      <SalesChannelTable
        rows={data?.brands ?? []}
        total={data?.total ?? null}
        compareRows={data?.compare?.brands ?? null}
        compareTotal={data?.compare?.total ?? null}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        onSelectBrand={(brand) => setSelectedDetailBrand(brand)}
      />
      </div>
    </div>
  )
}
