import { axiosInstance } from "./axios-instance"

// Mirrors jsw-sales-ops/core's PlatformCode (brands.schema.prisma).
export const PLATFORM_CODES = ["shopee", "lazada", "tiktok", "offline", "meta", "unknown"] as const
export type PlatformCode = (typeof PLATFORM_CODES)[number]

export interface BrandPlatformApiModel {
  platform: PlatformCode
  isActive: boolean
}

// Mirrors jsw-sales-ops/core's BrandDto (features/brands/brands.service.ts).
export interface BrandApiModel {
  id: number
  code: string
  name: string
  launchDate: string | null
  isArchived: boolean
  aliases: string[]
  kolBackendBrandId: string | null
  platforms: BrandPlatformApiModel[]
}

export interface CreateBrandPayload {
  code: string
  name: string
  launchDate?: string
  aliases?: string[]
  platforms?: BrandPlatformApiModel[]
}

// No `code` — immutable after creation, see jsw-sales-ops's
// update-brand.dto.ts comment (importer/*.py scripts still key
// hardcoded per-brand logic off the literal code string).
export interface UpdateBrandPayload {
  name?: string
  launchDate?: string
  aliases?: string[]
  // Full desired list, not a delta — the backend replaces whatever's
  // currently stored rather than diffing.
  platforms?: BrandPlatformApiModel[]
}

export type BrandStatus = "active" | "archived" | "all"

// No `status` (the default every other caller already relies on —
// the importer's brand picker, etc.) keeps returning active-only.
export async function fetchBrands(status?: BrandStatus): Promise<BrandApiModel[]> {
  const { data } = await axiosInstance.get<BrandApiModel[]>("/brands", {
    params: status ? { status } : undefined,
  })
  return data
}

export async function fetchBrand(id: number): Promise<BrandApiModel> {
  const { data } = await axiosInstance.get<BrandApiModel>(`/brands/${id}`)
  return data
}

export async function createBrand(payload: CreateBrandPayload): Promise<BrandApiModel> {
  const { data } = await axiosInstance.post<BrandApiModel>("/brands", payload)
  return data
}

export async function updateBrand(id: number, payload: UpdateBrandPayload): Promise<BrandApiModel> {
  const { data } = await axiosInstance.patch<BrandApiModel>(`/brands/${id}`, payload)
  return data
}

// Soft-delete (isArchived = true) — not a hard delete, see backend's
// BrandsService.archive() comment.
export async function archiveBrand(id: number): Promise<void> {
  await axiosInstance.delete(`/brands/${id}`)
}

export async function unarchiveBrand(id: number): Promise<void> {
  await axiosInstance.patch(`/brands/${id}/unarchive`)
}
