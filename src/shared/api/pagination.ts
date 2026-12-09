// jsw-sales-ops/core's paginated list envelope (2026-10-15) — GET
// /daily-sales, /content-graphic, /creators, /kol-product-shipments,
// /promotion-campaigns and /users all return this instead of a bare array.
export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface Paginated<T> {
  data: T[]
  meta: PaginationMeta
}

export interface PaginationParams {
  page?: number
  limit?: number
}

// The backend rejects anything above this with a 400 ("limit must not be
// greater than 100") — also the largest Per Page option the tables offer.
export const MAX_PAGE_LIMIT = 100
