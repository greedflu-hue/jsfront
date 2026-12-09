// Client-facing shape mirrors jsw-sales-ops/core's BrandDto exactly (see
// shared/api/brands.ts) — no separate client model needed, this file just
// re-exports it under the names this page's UI already expects.
export type { BrandApiModel as Brand, BrandPlatformApiModel as BrandPlatform } from "@/shared/api/brands"
export { PLATFORM_CODES } from "@/shared/api/brands"
export type { PlatformCode } from "@/shared/api/brands"
