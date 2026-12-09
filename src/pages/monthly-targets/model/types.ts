export type { MonthlyTargetApiModel as MonthlyTarget } from "@/shared/api/monthly-targets"

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** "2026-11-01" → "Nov 2026". */
export function formatPeriod(periodMonth: string): string {
  const [y, m] = periodMonth.split("-").map(Number)
  return y && m ? `${MONTH_ABBR[m - 1]} ${y}` : periodMonth
}
