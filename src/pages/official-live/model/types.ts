export type LivePlatform = "Shopee" | "TikTok" | "Lazada"
export type LiveStatus = "Scheduled" | "Completed" | "Cancelled"
export type LiveSection = "needs_attention" | "history"

export interface LiveProductItem {
  id: string
  name: string
  unitsSold: number
  gmv: string
  rawGmv: number
}

export interface LivePerformanceMetrics {
  totalRevenue: string
  rawRevenue: number
  ordersCount?: number
  peakViewers?: number
  totalViewers?: number
  viewers?: number
  avgWatchTime?: string
  avgViewDurationSec?: number
  commentRate?: number
  tapThroughRatePreview?: number
  tapThroughRate?: number
  orderRate?: number
  mcCost?: number
  duration?: string
  roas?: string
  schedulingNote?: string
  remarks?: string
  topProducts?: LiveProductItem[]
  lastUpdatedBy?: string
  lastUpdatedAt?: string
}

export interface LiveSession {
  id: string
  date: string
  fullDate?: string
  brand: string
  platform: LivePlatform
  campaign: string
  time: string
  mc: string
  status: LiveStatus
  revenue: string
  rawRevenue?: number
  section: LiveSection
  targetRevenue?: string
  notes?: string
  remarks?: string
  cancellationReason?: string
  performance?: LivePerformanceMetrics
  lastUpdatedBy?: string
  lastUpdatedAt?: string
}

