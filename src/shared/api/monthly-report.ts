import { axiosInstance } from "./axios-instance"

/**
 * One month of GET /monthly-report — confirmed live 2026-10-02. Sales and
 * cost fields are raw baht; roas* are ratios, null when that platform had
 * no ads expense that month (not a real 0 — "no campaign" vs "campaign,
 * zero return" are different situations); the ROI fields come back null
 * when they can't be computed.
 */
export interface MonthlyReportMonth {
  /** First day of the month, YYYY-MM-01. */
  periodMonth: string
  overallSales: number
  onlineSales: number
  shopeeSales: number
  lazadaSales: number
  tiktokSales: number
  roasShopee: number | null
  roasLazada: number | null
  roasTiktok: number | null
  roasMeta: number | null
  mcCost: number
  officialLive: number
  officialRoi: number | null
  unpaidShopee: number
  unpaidTiktok: number
  unpaidAffiliate: number
  paidAffiliate: number
  paidCost: number
  paidRoi: number | null
  paidGmv: number
}

export type MonthlyReportMetricKey = Exclude<keyof MonthlyReportMonth, "periodMonth">

export interface MonthlyReportResponse {
  brand: string
  /** Oldest first — the 12 months ending at endMonth. */
  months: MonthlyReportMonth[]
  /**
   * Index-aligned with `months`, each shifted back exactly one year —
   * previousYearMonths[i] is the same calendar month as months[i], one
   * year earlier. For the GMV Trend chart's YoY overlay line.
   */
  previousYearMonths: MonthlyReportMonth[]
}

/** `brand` is required; `endMonth` is YYYY-MM. */
export async function fetchMonthlyReport(params: { brand: string; endMonth: string }): Promise<MonthlyReportResponse> {
  const { data } = await axiosInstance.get<MonthlyReportResponse>("/monthly-report", { params })
  return data
}
