import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

// Mirrors jsw-sales-ops/core's PromotionCampaignDto (promotion-campaigns.service.ts).
// platform/minSpend/maxCap and promoDateEnd landed 2026-09-11 — see that
// commit for the campaignPeriod-is-now-unused decision (dropped in favor
// of a real promoDate/promoDateEnd range) and the platform/minSpend/maxCap
// provisional-pending-Marketing-confirmation note. `status` was dropped
// from the backend entirely 2026-09-16 (never had a confirmed meaning,
// nothing ever wrote to it) — client-side status is derived from dates
// instead, see model/types.ts's computePromotionStatus. The same commit
// added totalGmv/totalUsed/totalDiscountAmt/totalOrders — results
// entered once a promo has actually run, see PromotionCampaignWritePayload.
export interface PromotionCampaignApiModel {
  id: string
  brand: string
  campaignName: string
  platform: string | null
  promoDate: string | null
  promoDateEnd: string | null
  timeSlot: string | null
  discountDetail: string | null
  minSpend: number | null
  maxCap: number | null
  promoType: string | null
  qty: number | null
  details: string | null
  totalGmv: number | null
  totalUsed: number | null
  totalDiscountAmt: number | null
  totalOrders: number | null
  // Results-stage note, distinct from discountDetail. updatedBy/updatedAt
  // are set server-side from the authenticated request on every write —
  // never sent by the client, see PromotionCampaignWritePayload.
  remarks: string | null
  updatedBy: string | null
  updatedAt: string | null
}

export interface PromotionCampaignWritePayload {
  brand: string
  campaignName: string
  platform?: string
  promoDate: string
  promoDateEnd?: string
  timeSlot?: string
  discountDetail?: string
  minSpend?: number
  maxCap?: number
  promoType?: string
  qty?: number
  details?: string
  // Results — update-only on the backend (rejected on create, there's
  // nothing real to report yet at creation time). Callers building a
  // create payload must leave these off entirely, not just undefined.
  totalGmv?: number
  totalUsed?: number
  totalDiscountAmt?: number
  totalOrders?: number
  remarks?: string
}

// Paginated server-side — see pagination.ts. `date` matches campaigns
// running on that day (promoDate…promoDateEnd overlap), startDate/endDate
// a range overlap.
export async function fetchPromotionCampaigns(params?: PaginationParams & {
  brand?: string
  date?: string
  startDate?: string
  endDate?: string
}): Promise<Paginated<PromotionCampaignApiModel>> {
  const { data } = await axiosInstance.get<Paginated<PromotionCampaignApiModel>>(
    "/promotion-campaigns",
    { params }
  )
  return data
}

export async function fetchPromotionCampaign(id: string): Promise<PromotionCampaignApiModel> {
  const { data } = await axiosInstance.get<PromotionCampaignApiModel>(
    `/promotion-campaigns/${id}`
  )
  return data
}

export async function createPromotionCampaign(
  payload: PromotionCampaignWritePayload
): Promise<PromotionCampaignApiModel> {
  const { data } = await axiosInstance.post<PromotionCampaignApiModel>(
    "/promotion-campaigns",
    payload
  )
  return data
}

export async function updatePromotionCampaign(
  id: string,
  payload: Partial<PromotionCampaignWritePayload>
): Promise<PromotionCampaignApiModel> {
  const { data } = await axiosInstance.patch<PromotionCampaignApiModel>(
    `/promotion-campaigns/${id}`,
    payload
  )
  return data
}

export async function deletePromotionCampaign(id: string): Promise<void> {
  await axiosInstance.delete(`/promotion-campaigns/${id}`)
}
