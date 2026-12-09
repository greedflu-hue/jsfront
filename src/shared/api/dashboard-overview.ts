import { axiosInstance } from "./axios-instance"

export type DashboardCompareMode = "previous_period" | "previous_year" | "custom"

/**
 * One row of GET /dashboard-overview — per brand, and the same shape
 * again for the "Total" row. Raw numbers for the selected [startDate,
 * endDate] range; formatting happens where it's displayed.
 */
export interface DashboardBrandRow {
  /** Brand code, e.g. "RDL" — or "Total" on the summary row. */
  brand: string

  revOnlineActual: number
  /** Sum of monthly_targets.revenueTarget across every month the range touches. */
  revOnlineTarget: number | null

  adsGmv: number
  adsExpense: number
  /** adsGmv / adsExpense, null when adsExpense is 0 (no ads spend at all — distinct from a real 0 return). */
  adsRoas: number | null

  affiliateLiveRev: number
  officialLiveRev: number
  officialLiveHours: number

  /** Distinct creators with a KOL performance row in any month the range touches. */
  kolActual: number
  kolTarget: number | null

  /** Same as adsExpense. */
  budgetUsedAmount: number
  budgetPlanned: number | null
  /** budgetUsedAmount / budgetPlanned × 100. */
  budgetUsedPct: number | null
}

/** Same row shape as `brands`/`total`, for whatever range `compareMode` resolved to. */
export interface DashboardCompare {
  startDate: string
  endDate: string
  brands: DashboardBrandRow[]
  total: DashboardBrandRow
}

export interface DashboardOverviewResponse {
  /** YYYY-MM-DD, the resolved range actually used. */
  startDate: string
  endDate: string
  brands: DashboardBrandRow[]
  total: DashboardBrandRow
  /** All-brand ROAS for the equal-length period immediately before startDate, null when that period had no ads expense. */
  previousPeriodRoas: number | null
  /** Present only when the request carried a compareMode. */
  compare?: DashboardCompare
}

/** Both startDate/endDate default to the 1st of the current month through today when omitted. */
export async function fetchDashboardOverview(params: {
  startDate?: string
  endDate?: string
  compareMode?: DashboardCompareMode
  compareStartDate?: string
  compareEndDate?: string
}): Promise<DashboardOverviewResponse> {
  const { data } = await axiosInstance.get<DashboardOverviewResponse>("/dashboard-overview", {
    params: {
      startDate: params.startDate || undefined,
      endDate: params.endDate || undefined,
      compareMode: params.compareMode || undefined,
      compareStartDate: params.compareStartDate || undefined,
      compareEndDate: params.compareEndDate || undefined,
    },
  })
  return data
}
