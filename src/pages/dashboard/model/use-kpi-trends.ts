import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchDailySales, type DailySalesGroup } from "@/shared/api/daily-sales"
import { MAX_PAGE_LIMIT } from "@/shared/api/pagination"
import { formatShortDate, parseIsoDate, toIsoDate } from "@/shared/lib/iso-date"
import type { KpiTrends } from "@/widgets/kpi-summary-row"

// A year of 3 brands is ~11 pages; past this the sparkline is too dense to read anyway.
const MAX_PAGES = 15

async function fetchAllDailySales(startDate: string, endDate: string): Promise<DailySalesGroup[]> {
  const rows: DailySalesGroup[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await fetchDailySales({ startDate, endDate, page, limit: MAX_PAGE_LIMIT })
    rows.push(...res.data)
    if (page >= res.meta.totalPages) break
  }
  return rows
}

/**
 * Day-by-day series for the KPI cards' sparklines, built from GET
 * /daily-sales summed across brands. Trailing days nobody has entered yet
 * (e.g. today before the import) are dropped so the line doesn't dive to
 * zero at the end.
 */
export function toKpiTrends(rows: DailySalesGroup[], startDate: string, endDate: string): KpiTrends {
  const byDate = new Map<string, { gmv: number; adsGmv: number; adsExpense: number }>()
  for (const r of rows) {
    const d = byDate.get(r.date) ?? { gmv: 0, adsGmv: 0, adsExpense: 0 }
    d.gmv += r.gmv
    d.adsGmv += r.adsGmv
    d.adsExpense += r.adsExpense
    byDate.set(r.date, d)
  }

  const dates: string[] = []
  const start = parseIsoDate(startDate)
  const end = parseIsoDate(endDate)
  if (start && end) {
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) dates.push(toIsoDate(d))
  }
  const hasData = (date: string) => {
    const d = byDate.get(date)
    return !!d && (d.gmv !== 0 || d.adsExpense !== 0)
  }
  while (dates.length > 0 && !hasData(dates[dates.length - 1])) dates.pop()

  let spent = 0
  return {
    labels: dates.map((d) => formatShortDate(d, { year: false })),
    revenue: dates.map((d) => byDate.get(d)?.gmv ?? 0),
    roas: dates.map((d) => {
      const day = byDate.get(d)
      return day && day.adsExpense > 0 ? day.adsGmv / day.adsExpense : null
    }),
    budgetCumulative: dates.map((d) => (spent += byDate.get(d)?.adsExpense ?? 0)),
  }
}

/** `startDate`/`endDate` are the resolved range from GET /dashboard-overview. */
export function useKpiTrends(startDate: string | undefined, endDate: string | undefined) {
  return useQuery({
    queryKey: ["kpi-trends", startDate, endDate],
    queryFn: async () => toKpiTrends(await fetchAllDailySales(startDate!, endDate!), startDate!, endDate!),
    enabled: !!startDate && !!endDate,
    placeholderData: keepPreviousData,
  })
}
