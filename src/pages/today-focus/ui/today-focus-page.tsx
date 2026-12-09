import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchTodayFocus } from "@/shared/api/today-focus"
import { DatePickerField } from "@/shared/ui/date-picker-field"
import { TodayFocusTable } from "./today-focus-table"
import { BrandDailyDetailView } from "./brand-daily-detail-view"
import { DayAgendaCards } from "./day-agenda-cards"
import { formatDayDate } from "@/shared/lib/iso-date"
import { FadeIn } from "@/shared/ui/fade-in"

function formatSnapshotDate(iso: string): string {
  return formatDayDate(iso)
}

export function TodayFocusPage() {
  const [selectedBrandDetail, setSelectedBrandDetail] = React.useState<string | null>(null)
  // "" = let the server pick today (its own clock), per GET /today-focus.
  const [date, setDate] = React.useState("")

  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["today-focus", date],
    queryFn: () => fetchTodayFocus(date || undefined),
    // A new date keeps the last day's table on screen (dimmed below)
    // instead of dropping back to skeleton rows while it loads.
    placeholderData: keepPreviousData,
  })

  if (selectedBrandDetail) {
    return (
      <FadeIn key="detail">
        <BrandDailyDetailView
          brand={selectedBrandDetail}
          onBack={() => setSelectedBrandDetail(null)}
          onBrandChange={(newBrand) => setSelectedBrandDetail(newBrand)}
          initialDate={data?.date ?? date}
        />
      </FadeIn>
    )
  }

  return (
    <div key="overview" className="flex flex-col gap-6 p-4 md:p-8 animate-in fade-in duration-300 motion-reduce:animate-none">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Today's Focus - Daily
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Daily KPI snapshot per brand
            {data && <> · {formatSnapshotDate(data.date)} (MTD from the 1st)</>}
          </p>
        </div>

        <DatePickerField value={date} onChange={setDate} className="h-9 w-[160px] rounded-lg" />
      </div>

      <div className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
      <TodayFocusTable
        rows={data?.brands ?? []}
        total={data?.total ?? null}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        onSelectBrand={(brand) => setSelectedBrandDetail(brand)}
      />
      </div>

      {/* The snapshot's own date — server "today" when no date is picked. */}
      <DayAgendaCards date={data?.date ?? (date || undefined)} />
    </div>
  )
}
