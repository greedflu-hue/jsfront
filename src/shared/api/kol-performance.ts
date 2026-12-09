import { axiosInstance } from "./axios-instance"

/** One performance round for a creator×brand pairing, from GET /kol-performance. */
export interface KolPerformanceEntry {
  id: string
  brand: string
  creatorAccountName: string
  creatorPlatform: string
  entryType: "paid" | "barter" | "affiliate_creator"
  /** YYYY-MM-DD (always the 1st of the month), or null if not yet known. */
  periodMonth: string | null
  roundStatus: string | null
  /** Cash fee — paid KOLs only; null for barter/affiliate_creator. */
  rateCard: number | null
  /** YYYY-MM-DD */
  periodPost: string | null
  periodCode: string | null
  commissionPct: number | null
  commissionAmount: number | null
  adsCost: number | null
  postLink: string | null
  hasAds: boolean
  gencode: string | null
  /** Numeric string — can exceed JS's safe integer range. */
  impressions: string | null
  reach: string | null
  /** EQQ/Laka only — one combined total instead of separate likes/comments/shares/saves. Numeric string. */
  engagement: string | null
  likes: number | null
  comments: number | null
  shares: number | null
  saves: number | null
  /** Barter KOLs' product cost booked as their fee. */
  productWriteOffCost: number | null
  gmv: number | null
  bestSellingSku: string | null
  bestSellingSkuRevenue: number | null
  /** Mirrors the linked kol_product_shipments row, if any — barter's real "cost" lives there. */
  productCost: number | null
  /** The linked shipment's product, joined in by the backend (2026-10-15) — what barter rounds show as their product. */
  productName: string | null
  // Set server-side on every write; updatedBy is already a display name,
  // and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
}

export interface ListKolPerformanceParams {
  brand?: string
  entryType?: string
  accountName?: string
  startDate?: string
  endDate?: string
}

export async function fetchKolPerformance(
  params: ListKolPerformanceParams = {}
): Promise<KolPerformanceEntry[]> {
  const { data } = await axiosInstance.get<KolPerformanceEntry[]>("/kol-performance", { params })
  return data
}
