const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "2026-08-01" (or "2026-08") → "Aug 2026". */
export function formatMonthLabel(periodMonth: string): string {
  const [y, m] = periodMonth.split("-").map(Number)
  return y && m ? `${MONTH_ABBR[m - 1]} ${y}` : periodMonth
}

const MONTH_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

/** "2026-08-01" → "August" — for the table, where the year picker already says the year. */
export function formatMonthFull(periodMonth: string): string {
  const m = Number(periodMonth.split("-")[1])
  return m ? MONTH_FULL[m - 1] : periodMonth
}

/** "2026-08-01" → "Aug" — for chart axes, where the year is in the range label. */
export function formatMonthShort(periodMonth: string): string {
  const m = Number(periodMonth.split("-")[1])
  return m ? MONTH_ABBR[m - 1] : periodMonth
}

/** Current calendar year, e.g. "2026". */
export function currentYear(): string {
  return String(new Date().getFullYear())
}

/** The last `count` years, newest first — options for the year picker. */
export function recentYears(count = 3): string[] {
  const now = new Date().getFullYear()
  return Array.from({ length: count }, (_, i) => String(now - i))
}

/**
 * endMonth (YYYY-MM) to request for a calendar year. GET /monthly-report
 * returns the 12 months ending at endMonth: December for a past year, but
 * only up to this month for the current one — callers then keep just
 * that year's months (see inYear), so the table runs Jan → now.
 */
export function yearEndMonth(year: string): string {
  const now = new Date()
  if (Number(year) === now.getFullYear()) {
    return `${year}-${String(now.getMonth() + 1).padStart(2, "0")}`
  }
  return `${year}-12`
}

/** True when a YYYY-MM-DD periodMonth falls in `year`. */
export function inYear(periodMonth: string, year: string): boolean {
  return periodMonth.startsWith(`${year}-`)
}
