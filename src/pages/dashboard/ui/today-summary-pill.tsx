import { Link } from "@tanstack/react-router"
import { CalendarDays, ChevronRight } from "lucide-react"
import { toIsoDate } from "@/shared/lib/iso-date"
import { isOnAir, useNow } from "@/shared/lib/on-air"
import { OnAirBadge } from "@/shared/ui/on-air-badge"
import { useDayAgenda } from "@/pages/today-focus"

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

// Topbar pill on the Dashboard: a glance at today's lives and promotions
// that links through to Today's Focus, with a LIVE marker while any of
// them is on air. Renders nothing until both counts are in, then fades in.
export function TodaySummaryPill() {
  const now = useNow()
  const today = toIsoDate(now)
  const { events, promotions, isEventsLoading, isPromotionsLoading } = useDayAgenda(today)
  if (isEventsLoading || isPromotionsLoading) return null
  const onAirCount = events.filter((e) => isOnAir(today, e.time, e.endTime, now)).length

  // The fade-in sits on a wrapper: Tailwind's duration-* sets transition
  // timing too, and the pill's hover colour should stay quick and in step
  // with the bold counts inside it.
  return (
    <span className="hidden animate-in fade-in duration-500 motion-reduce:animate-none md:inline-flex">
      <Link
        to="/marketing/today-focus"
        className="group inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-primary"
      >
        <CalendarDays className="size-3.5" />
        {events.length === 0 && promotions.length === 0 ? (
          <span>Nothing scheduled today</span>
        ) : (
          <span>
            Today: <strong className="font-semibold text-foreground transition-colors group-hover:text-primary">{plural(events.length, "live")}</strong>
            {" · "}
            <strong className="font-semibold text-foreground transition-colors group-hover:text-primary">{plural(promotions.length, "promotion")}</strong>
          </span>
        )}
        {onAirCount > 0 && <OnAirBadge className="ml-0.5" />}
        <ChevronRight className="size-3 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </span>
  )
}
