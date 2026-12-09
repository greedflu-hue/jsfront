export interface DailySalesEntry {
  id: string
  /** Brand code (e.g. "RDL") — show it with useBrandName(). */
  brand: string
  // Same code as `brand` — what GET /daily-sales/breakdown filters on,
  // the same way GET /daily-sales does.
  brandCode: string
  date: string // YYYY-MM-DD
  dateGroup: string // e.g. "TUESDAY, AUGUST 25, 2026"
  gmv: string
  /** Numeric GMV behind `gmv`, for the per-day totals in the table's date headers. */
  rawGmv?: number
  adsGmv: string
  adsExpense: string
  roas: string
  rawRoas: number
  updatedBy?: string
  /** ISO timestamp of the latest write. */
  updatedAt?: string
}

