const MONTH_NAMES_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/**
 * Today's date as a "D Mon YYYY" label, e.g. "18 Sep 2026" — used for
 * default entry dates in Add/Edit modals (not date-range filtering).
 */
export function getCurrentDayLabel(): string {
  const now = new Date()
  return `${now.getDate()} ${MONTH_NAMES_SHORT[now.getMonth()]} ${now.getFullYear()}`
}

/** Today's date as an ISO "YYYY-MM-DD" string. */
export function getCurrentIsoDate(): string {
  const now = new Date()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${m}-${d}`
}

/** Today's day-of-month (1-31). */
export function getCurrentDayOfMonth(): number {
  return new Date().getDate()
}

/** Today as { day, month (0-11), year }. */
export function getTodayParts(): { day: number; month: number; year: number } {
  const now = new Date()
  return { day: now.getDate(), month: now.getMonth(), year: now.getFullYear() }
}

/** Number of days in the current month. */
export function getDaysInCurrentMonth(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
}

/**
 * True if an ISO "YYYY-MM-DD" row/item range ([itemStart, itemEnd], both
 * inclusive) overlaps the Start Date / End Date filter range. An empty
 * filter bound means "unbounded" on that side, and an entirely empty
 * filter (both bounds "") always matches — no date filter applied.
 */
export function rangesOverlap(
  itemStartIso: string,
  itemEndIso: string,
  filterStartIso: string,
  filterEndIso: string
): boolean {
  const itemStart = new Date(itemStartIso)
  const itemEnd = new Date(itemEndIso)
  if (isNaN(itemStart.getTime()) || isNaN(itemEnd.getTime())) return true

  if (filterStartIso) {
    const filterStart = new Date(filterStartIso)
    if (itemEnd < filterStart) return false
  }
  if (filterEndIso) {
    const filterEnd = new Date(filterEndIso)
    if (itemStart > filterEnd) return false
  }
  return true
}

/**
 * True if an ISO "YYYY-MM-DD" row date falls within the Start Date / End
 * Date filter range (inclusive). An empty filter bound means "unbounded"
 * on that side, and an entirely empty filter always matches.
 */
export function isDateInRange(
  rowIso: string,
  filterStartIso: string,
  filterEndIso: string
): boolean {
  return rangesOverlap(rowIso, rowIso, filterStartIso, filterEndIso)
}
