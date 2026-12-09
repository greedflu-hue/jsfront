// "Instagram" isn't a real PlatformCode value on the backend (see
// brands.schema.prisma) — offline/meta/unknown aren't listed here either
// since they have no filter option yet, but toAffiliateSession falls back
// to showing the raw platform string for anything not in PLATFORM_LABELS.
export type AffiliatePlatform = "Shopee" | "TikTok" | "Lazada"
export type AffiliateType = "Paid" | "Unpaid"
export type AffiliateStatus = "Scheduled" | "Completed" | "Cancelled"

export interface AffiliatePerformanceMetrics {
  totalRevenue: string
  rawRevenue: number
  viewers?: number
  totalViewers?: number
  avgViewDurationSec?: number
  commentRate?: number
  tapThroughRate?: number
  orderRate?: number
  cost?: number
  remarks?: string
  lastUpdatedBy?: string
  lastUpdatedAt?: string
}

export interface AffiliateSession {
  id: string
  date: string
  fullDate?: string
  brand: string
  creator: string
  platform: AffiliatePlatform
  campaign: string
  time: string
  type: AffiliateType
  status: AffiliateStatus
  revenue: string
  rawRevenue?: number
  notes?: string
  remarks?: string
  cancellationReason?: string
  performance?: AffiliatePerformanceMetrics
  lastUpdatedBy?: string
  lastUpdatedAt?: string
}
