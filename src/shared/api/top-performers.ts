import { axiosInstance } from "./axios-instance"

/**
 * One month of a ranked KOL/Barter creator's trend, from
 * GET /top-performers/kols. `month` is "Jan".."Dec"; every creator gets
 * all 12 entries (zeroed where that month has no data).
 */
export interface TopKolMonth {
  month: string
  cost: number
  impressions: number
  comments: number
  saves: number
  shares: number
  /**
   * Named "cpv" on the API, but it's cost ÷ impressions × 1000 — i.e. CPM
   * (verified 2026-10-15: 3500 / 15000 → 233.33), so the UI labels it CPM.
   * 0 when cost or impressions is 0, not NaN/Infinity.
   */
  cpv: number
}

export interface TopKol {
  rank: number
  creator: string
  /** The ranking criterion — GMV itself isn't shown as its own column. */
  totalGmv: number
  months: TopKolMonth[]
}

export interface TopKolsResponse {
  brand: string
  entryType: "paid" | "barter"
  year: number
  kols: TopKol[]
}

export async function fetchTopKols(
  brand: string,
  entryType: "paid" | "barter",
  year?: number
): Promise<TopKolsResponse> {
  const { data } = await axiosInstance.get<TopKolsResponse>("/top-performers/kols", {
    params: { brand, entryType, year },
  })
  return data
}

/** One ranked post/video from GET /top-performers/content. */
export interface TopContentItem {
  rank: number
  link: string | null
  contentPillar: string | null
  /** YYYY-MM-DD */
  postDate: string
  views: number
  comments: number
  saves: number
  shares: number
  /** 0 when views is 0, not NaN/Infinity. */
  viewToSavePct: number
  hasAds: boolean
}

export interface TopContentResponse {
  brand: string
  contentType: "video" | "post"
  items: TopContentItem[]
}

/** `startDate`/`endDate` (YYYY-MM-DD) default to the current calendar year. */
export async function fetchTopContent(
  brand: string,
  contentType: "video" | "post",
  startDate?: string,
  endDate?: string
): Promise<TopContentResponse> {
  const { data } = await axiosInstance.get<TopContentResponse>("/top-performers/content", {
    params: { brand, contentType, startDate, endDate },
  })
  return data
}
