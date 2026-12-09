import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * "All / Yesterday" is a shortcut onto an existing date-range filter (not
 * a separate filter axis) — flipping to Yesterday sets the range to just
 * that one day; flipping back to All clears it. `isYesterdayOnly` is
 * derived from the current range rather than tracked as its own state, so
 * changing the range some other way (e.g. via the date popover) naturally
 * falls back to "All" instead of the two getting out of sync.
 */
export function useYesterdayToggle(
  dateRange: DateRangeFilterValue,
  onChange: (range: DateRangeFilterValue) => void
) {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayIso = toIsoDate(yesterday)
  const isYesterdayOnly = dateRange.startDate === yesterdayIso && dateRange.endDate === yesterdayIso
  const toggle = (checked: boolean) => {
    onChange(checked ? { startDate: yesterdayIso, endDate: yesterdayIso } : { startDate: "", endDate: "" })
  }
  return { isYesterdayOnly, toggle }
}
