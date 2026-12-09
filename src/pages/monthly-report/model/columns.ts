import type { MonthlyReportMetricKey, MonthlyReportMonth } from "@/shared/api/monthly-report"
import { formatBahtFull } from "@/shared/lib/format-baht"

export type ColumnKind = "baht" | "ratio"

export type ColumnDefinition = {
  id: MonthlyReportMetricKey
  label: string
  kind: ColumnKind
}

// Two lists = the two columns of the Customize Columns popover.
export const CUSTOMIZABLE_COLUMNS_LEFT: ColumnDefinition[] = [
  { id: "overallSales", label: "Overall Sales", kind: "baht" },
  { id: "onlineSales", label: "Online Sales", kind: "baht" },
  { id: "shopeeSales", label: "Shopee Sales", kind: "baht" },
  { id: "lazadaSales", label: "Lazada Sales", kind: "baht" },
  { id: "tiktokSales", label: "TikTok Sales", kind: "baht" },
  { id: "roasLazada", label: "ROAS Lazada", kind: "ratio" },
  { id: "roasShopee", label: "ROAS Shopee", kind: "ratio" },
  { id: "roasTiktok", label: "ROAS TikTok", kind: "ratio" },
  { id: "roasMeta", label: "ROAS Meta", kind: "ratio" },
  { id: "mcCost", label: "MC Cost", kind: "baht" },
]

export const CUSTOMIZABLE_COLUMNS_RIGHT: ColumnDefinition[] = [
  { id: "officialLive", label: "Official Live", kind: "baht" },
  { id: "officialRoi", label: "Official ROI", kind: "ratio" },
  { id: "unpaidShopee", label: "Unpaid Shopee", kind: "baht" },
  { id: "unpaidTiktok", label: "Unpaid TikTok", kind: "baht" },
  { id: "unpaidAffiliate", label: "Unpaid Affiliate", kind: "baht" },
  { id: "paidAffiliate", label: "Paid Affiliate", kind: "baht" },
  { id: "paidCost", label: "Paid Cost", kind: "baht" },
  { id: "paidRoi", label: "Paid ROI", kind: "ratio" },
  { id: "paidGmv", label: "Paid GMV", kind: "baht" },
]

export const ALL_CUSTOMIZABLE_COLUMNS: ColumnDefinition[] = [
  ...CUSTOMIZABLE_COLUMNS_LEFT,
  ...CUSTOMIZABLE_COLUMNS_RIGHT,
]

export const DEFAULT_COLUMNS: MonthlyReportMetricKey[] = [
  "overallSales",
  "onlineSales",
  "shopeeSales",
  "lazadaSales",
  "tiktokSales",
]

/** Cell text plus a full-precision hover title. */
export function formatCell(month: MonthlyReportMonth, col: ColumnDefinition): { text: string; title?: string } {
  const value = month[col.id]
  if (value === null) return { text: "—" }
  if (col.kind === "ratio") return { text: `${value.toFixed(2)}x` }
  // Whole baht in the table (not ฿4.18M) so rows can be compared and checked
  // against the sheet; the hover title keeps the satang.
  return { text: `฿${Math.round(value).toLocaleString("en-US")}`, title: formatBahtFull(value) }
}
