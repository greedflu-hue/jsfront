import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

/** One brand campaign a creator account works on, and who looks after it there. */
export interface CreatorCampaign {
  brand: string
  picName: string | null
  isActive: boolean
}

/**
 * One creator account from jsw-sales-ops/core's GET /creators — confirmed
 * live 2026-10-01. A row is a single account on one platform (not a person
 * with several socials, like the old /creators/search shape).
 */
export interface Creator {
  id: number
  accountName: string
  platform: string
  followerCount: number | null
  tier: string | null
  note: string | null
  isActive: boolean
  campaigns: CreatorCampaign[]
}

// GET /creators on jsw-sales-ops/core — the whole roster, no params. (Was
// GET /creators/search?q= until 2026-10-01; that route now 404s.)
// Paginated server-side — see pagination.ts.
export async function fetchCreators(params?: PaginationParams & { platform?: string }): Promise<Paginated<Creator>> {
  const { data } = await axiosInstance.get<Paginated<Creator>>("/creators", { params })
  return data
}
