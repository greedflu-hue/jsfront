import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

// Mirrors jsw-sales-ops/core's GET /content-graphic response — one row per
// planned/posted piece of content. Most fields are nullable in practice:
// the content team fills the sheet in over time, so pillar/format/status/
// contentName are routinely still blank for newly-added rows.
export interface ContentGraphicItem {
  id: string
  brand: string
  postDate: string
  campaign: string | null
  contentName: string | null
  contentType: string | null
  contentPillar: string | null
  format: string | null
  platform: string
  postLink: string | null
  status: string | null
  remarks: string | null
  hasAds: boolean
  // BigInt columns on the backend, sent as strings (not number) to avoid
  // silent precision loss — parse before doing arithmetic on them.
  views: string | null
  likes: number | null
  comments: number | null
  saves: number | null
  shares: number | null
  views30d: string | null
  likes30d: number | null
  comments30d: number | null
  saves30d: number | null
  shares30d: number | null
  results30dAt: string | null
  resultsUnlockAt: string | null
  // Set server-side on every write; updatedBy is already a display name,
  // and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
}

// Paginated server-side, newest postDate first — see pagination.ts.
export async function fetchContentGraphicItems(params?: PaginationParams & {
  brand?: string
  platform?: string
  startDate?: string
  endDate?: string
}): Promise<Paginated<ContentGraphicItem>> {
  const { data } = await axiosInstance.get<Paginated<ContentGraphicItem>>("/content-graphic", { params })
  return data
}
