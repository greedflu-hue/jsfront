// Calendar-month helpers on "YYYY-MM" keys — plain string math, no Date
// timezone shifts. Used to page Official/Affiliate Live's brand groups a
// month at a time.

/** "2026-10-15" → "2026-10" */
export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7)
}

/** "2026-10" ± n months → "2026-11" / "2026-09", across year boundaries. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number)
  const total = y * 12 + (m - 1) + delta
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`
}

/** First and last day of a month as ISO dates: "2026-02" → 2026-02-01 … 2026-02-28. */
export function monthBounds(month: string): { startDate: string; endDate: string } {
  const [y, m] = month.split("-").map(Number)
  const lastDay = new Date(y, m, 0).getDate()
  return { startDate: `${month}-01`, endDate: `${month}-${String(lastDay).padStart(2, "0")}` }
}

/** This month in local time — not toISOString(), which is UTC and a day behind in Bangkok before 7am. */
export function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

/**
 * The month a date filter "is on": its end date's month, else its start's
 * (an open-ended "from" range like Upcoming), else the current month.
 */
export function monthForRange(range: { startDate: string; endDate: string }): string {
  if (range.endDate) return monthOf(range.endDate)
  if (range.startDate) return monthOf(range.startDate)
  return currentMonth()
}

/** The month a range covers exactly (1st through last day), or null for any other range. */
export function wholeMonthOf(range: { startDate: string; endDate: string }): string | null {
  if (!range.startDate) return null
  const month = monthOf(range.startDate)
  const bounds = monthBounds(month)
  return range.startDate === bounds.startDate && range.endDate === bounds.endDate ? month : null
}
