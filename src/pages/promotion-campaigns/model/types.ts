export type PromotionPlatform = "All" | "Shopee" | "TikTok" | "Lazada"
export type PromotionType = string
export type PromotionStatus = "Active" | "Ended"

export interface PromotionCampaign {
  id: string
  dateLabel: string
  startDate: string
  endDate: string
  brand: string
  campaignName: string
  platform: PromotionPlatform
  timeSlot?: string
  promoType: PromotionType
  minSpend?: number
  maxCap?: number
  qty?: number
  discountRule?: string
  internalNotes?: string
  orders?: number
  totalGmv?: number
  totalUsed?: number
  totalDiscountAmt?: number
  status: PromotionStatus
  updatedBy?: string
  updatedAt?: string
  /** Raw ISO timestamp behind updatedAt — for the table's relative "3h ago". */
  updatedAtIso?: string
  remarks?: string
}

// The real backend has no working `status` column yet (see
// shared/api/promotion-campaigns.ts) — it's always null. "Active" vs
// "Ended" for the Actions column (editable vs view-only) and the detail
// modal's badge is derived from dates instead: still running (end date,
// or start date if no end, hasn't passed) vs already over. 2026-09-11,
// replacing an `row.status === "Active"` check that would have made
// every real campaign permanently view-only once wired to the API.
export function computePromotionStatus(campaign: Pick<PromotionCampaign, "endDate" | "startDate">): PromotionStatus {
  const todayIso = new Date().toISOString().slice(0, 10)
  const lastActiveDay = campaign.endDate || campaign.startDate
  return lastActiveDay >= todayIso ? "Active" : "Ended"
}
