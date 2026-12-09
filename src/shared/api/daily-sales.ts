import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

// Mirrors jsw-sales-ops/core's DailySalesGroup (features/daily-sales/daily-sales.service.ts) —
// already aggregated to (brand, date), ROAS computed here, not sent by the API.
export interface DailySalesGroup {
  brand: string
  date: string // YYYY-MM-DD
  // Latest write across the group's rows. updatedBy is already a display
  // name, and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
  gmv: number
  adsGmv: number
  adsExpense: number
}

// Paginated server-side, newest date first (then brand) — see pagination.ts.
export async function fetchDailySales(params?: PaginationParams & {
  brand?: string
  startDate?: string
  endDate?: string
}): Promise<Paginated<DailySalesGroup>> {
  const { data } = await axiosInstance.get<Paginated<DailySalesGroup>>("/daily-sales", { params })
  return data
}

// Mirrors jsw-dashboard-backend/core's DailySalesBreakdownDto
// (features/daily-sales/daily-sales.service.ts) — the same (brand, date)
// rows GET /daily-sales sums into gmv/adsGmv/adsExpense, split back out by
// platform/category/ad_channel for the View Entry modal. Raw numbers, same
// as DailySalesGroup — formatting happens where it's displayed.
export interface DailySalesBreakdown {
  shopeeNormal: number
  lazadaNormal: number
  tiktokNormal: number
  shopeeOfficialLive: number
  shopeeAffiliateLive: number
  lazadaOfficialLive: number
  lazadaAffiliateLive: number
  tiktokOfficialLive: number
  tiktokAffiliateLive: number
  // Sales outside the marketplaces — not in every backend build yet, so optional.
  thaimart?: number
  unallocated?: number
  metaCpasExpense: number
  metaCpasGmv: number
  metaAwarenessExpense: number
  metaAwarenessImpr: number
  shopeeAdsTotalExpense: number
  shopeeAdsTotalGmv: number
  shopeeAdsCpcExpense: number
  shopeeAdsCpcGmv: number
  shopeeAdsSearchExpense: number
  shopeeAdsSearchGmv: number
  shopeeAdsLiveExpense: number
  shopeeAdsLiveGmv: number
  lazadaAdsExpense: number
  lazadaAdsGmv: number
  tiktokAdsTotalExpense: number
  tiktokAdsTotalGmv: number
  tiktokAdsAwarenessExpense: number
  tiktokAdsAwarenessImpr: number
  tiktokAdsGmvMaxExpense: number
  tiktokAdsGmvMaxGmv: number
  tiktokAdsLiveGmvMaxExpense: number
  tiktokAdsLiveGmvMaxGmv: number
}

// brand must be the brand code (e.g. "RDL"), same as fetchDailySales — not
// the brand's name.
export async function fetchDailySalesBreakdown(brand: string, date: string): Promise<DailySalesBreakdown> {
  const { data } = await axiosInstance.get<DailySalesBreakdown>("/daily-sales/breakdown", {
    params: { brand, date },
  })
  return data
}
