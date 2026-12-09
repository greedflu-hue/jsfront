import * as React from "react"
import { Skeleton } from "@/shared/ui/skeleton"
import { useBrandName } from "@/shared/model/brands"
import { brandTheme } from "@/shared/lib/brand-theme"
import { getCurrentIsoDate } from "@/shared/lib/date-filter"
import { formatShortDate } from "@/shared/lib/iso-date"
import { useDayAgenda } from "../model/use-day-agenda"
import { ErrorState } from "@/shared/ui/error-state"

function ListSkeleton() {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {["w-3/4", "w-1/2", "w-2/3"].map((w) => (
        <li key={w} className="flex items-center gap-2">
          <Skeleton className="h-4 w-10 shrink-0 rounded-md" />
          <Skeleton className={`h-3 ${w}`} />
        </li>
      ))}
    </ul>
  )
}

function BrandChip({ brand }: { brand: string }) {
  const brandName = useBrandName()
  const theme = brandTheme(brand)
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] leading-none font-bold text-white ${theme.badge}`}
    >
      {brandName(brand)}
    </span>
  )
}

// "19:00 – 21:00", just the start when there's no end, "—" with neither.
function timeRange(start: string | null, end: string | null): string {
  if (!start) return "—"
  return end ? `${start} – ${end}` : start
}

function AgendaCard({
  title,
  count,
  isLoading,
  isStale,
  error,
  emptyText,
  onRetry,
  children,
}: {
  title: string
  count: number
  isLoading: boolean
  /** Showing the previous day's items while the new day loads — dimmed. */
  isStale: boolean
  error: unknown
  emptyText: string
  onRetry: () => void
  children: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        {!isLoading && !error && count > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] leading-none font-bold text-primary">
            {count}
          </span>
        )}
      </div>
      <div className={`transition-opacity motion-reduce:transition-none ${isStale ? "opacity-60" : ""}`}>
      {isLoading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState compact className="mt-4" error={error} fallback="Failed to load" onRetry={onRetry} />
      ) : count === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="mt-4 flex max-h-[280px] flex-col gap-2.5 overflow-y-auto pr-1 text-xs text-foreground/90">
          {children}
        </ul>
      )}
      </div>
    </div>
  )
}

/**
 * Today's Event + Promotion of the Day across every brand, for the day the
 * Today's Focus table is showing. Titles switch to the date when it isn't
 * today, same as the brand detail view's cards.
 */
export function DayAgendaCards({ date }: { date: string | undefined }) {
  const {
    events,
    promotions,
    isEventsLoading,
    isPromotionsLoading,
    isEventsStale,
    isPromotionsStale,
    eventsError,
    promotionsError,
    retryEvents,
    retryPromotions,
  } = useDayAgenda(date)
  const isToday = !date || date === getCurrentIsoDate()
  const dayText = date ? formatShortDate(date, { year: false }) : ""

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <AgendaCard
        title={isToday ? "Today's Event" : `Events · ${dayText}`}
        count={events.length}
        isLoading={isEventsLoading}
        isStale={isEventsStale}
        error={eventsError}
        emptyText="No Lives Scheduled This Day"
        onRetry={retryEvents}
      >
        {events.map((e) => (
          <li key={e.id} className="flex items-center gap-2">
            <BrandChip brand={e.brand} />
            <span className="min-w-0 truncate" title={`${e.kind} · ${e.title}`}>
              <span className="text-muted-foreground">{e.kind} · </span>
              {e.title}
            </span>
            <span className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {e.platform} · {timeRange(e.time, e.endTime)}
            </span>
          </li>
        ))}
      </AgendaCard>

      <AgendaCard
        title={isToday ? "Promotion of the Day" : `Promotions · ${dayText}`}
        count={promotions.length}
        isLoading={isPromotionsLoading}
        isStale={isPromotionsStale}
        error={promotionsError}
        emptyText="No Promotions Running This Day"
        onRetry={retryPromotions}
      >
        {promotions.map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <BrandChip brand={p.brand} />
            <span className="min-w-0 truncate font-semibold text-foreground" title={p.name}>
              {p.name}
            </span>
            {p.detail && (
              <span className="min-w-0 truncate text-muted-foreground" title={p.detail}>
                · {p.detail}
              </span>
            )}
            <span className="ml-auto shrink-0 text-[11px] text-muted-foreground">
              {[p.platform, p.timeSlot].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </AgendaCard>
    </div>
  )
}
