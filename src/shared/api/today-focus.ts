import { axiosInstance } from "./axios-instance"

/**
 * One row of GET /today-focus — per brand, and the same shape again for
 * the "Total" row. Raw numbers; formatting happens where it's displayed.
 * MTD figures run from the 1st of `date`'s month up to `date`.
 */
export interface TodayFocusRow {
  /** Brand code, e.g. "RDL" — or "Total" on the summary row. */
  brand: string

  /** Online sales MTD, ads excluded. */
  mtdRevOnlineActual: number
  mtdRevOnlineTarget: number | null

  /** Total sales on the day before `date`, ads excluded. */
  yesterdayRev: number

  mtdAdsGmv: number
  mtdAdsExpense: number
  /** mtdAdsGmv / mtdAdsExpense, 0 when expense is 0. */
  mtdAdsRoas: number

  affiliateLiveRevToday: number
  affiliateLiveRevMtd: number
  officialLiveRevToday: number
  officialLiveHoursToday: number

  /** Distinct creators that month. */
  kolActual: number
  kolTarget: number | null

  /** Same as mtdAdsExpense. */
  budgetUsedAmount: number
  /** monthly_targets.mktBudgetPlanned. */
  budgetPlanned: number | null
  /** budgetUsedAmount / budgetPlanned × 100. */
  budgetUsedPct: number | null
}

export interface TodayFocusResponse {
  /** YYYY-MM-DD the snapshot is for. */
  date: string
  brands: TodayFocusRow[]
  total: TodayFocusRow
}

/** `date` (YYYY-MM-DD) defaults to today in server time when omitted. */
export async function fetchTodayFocus(date?: string): Promise<TodayFocusResponse> {
  const { data } = await axiosInstance.get<TodayFocusResponse>("/today-focus", {
    params: date ? { date } : undefined,
  })
  return data
}

export const TODAY_FOCUS_SERIES_KEYS = [
  "overallSales",
  "onlineSales",
  "shopeeSales",
  "lazadaSales",
  "tiktokSales",
  "officialLiveSales",
  "affiliateLiveSales",
  "roasLazada",
  "roasShopee",
  "roasMeta",
  "roasTiktok",
] as const

export type TodayFocusSeriesKey = (typeof TODAY_FOCUS_SERIES_KEYS)[number]

/**
 * GET /today-focus/:brand/detail — one brand's daily series from the 1st
 * of the month up to the requested day. Every series lines up index-for-
 * index with `days`. Confirmed live 2026-10-02; `events` / `promotions`
 * have only been seen empty so far, so their item shape is still unknown.
 */
export interface TodayFocusDetail {
  brand: string
  /** YYYY-MM-DD, day 1 … the requested day. */
  days: string[]
  series: Record<TodayFocusSeriesKey, number[]>
  events: unknown[]
  promotions: unknown[]
}

/** `date` (YYYY-MM-DD) is assumed to work like GET /today-focus's — today in server time when omitted. */
export async function fetchTodayFocusDetail(brand: string, date?: string): Promise<TodayFocusDetail> {
  const { data } = await axiosInstance.get<TodayFocusDetail>(
    `/today-focus/${encodeURIComponent(brand)}/detail`,
    { params: date ? { date } : undefined }
  )
  return data
}
