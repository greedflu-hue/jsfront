import type { KolPerformanceEntry } from "@/shared/api/kol-performance"
import { formatMonthYear } from "@/shared/lib/iso-date"

const ENTRY_TYPE_LABEL: Record<string, string> = {
  paid: "Paid",
  barter: "Barter",
  affiliate_creator: "Affiliate",
}

export function entryTypeLabel(entryType: string): string {
  return ENTRY_TYPE_LABEL[entryType] ?? entryType
}

const PLATFORM_LABEL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "IG",
  tiktok: "TikTok",
  lemon8: "Lemon8",
  shopee: "Shopee",
}

export function platformLabel(platform: string): string {
  return PLATFORM_LABEL[platform.toLowerCase()] ?? platform
}

export function monthLabel(periodMonth: string | null): string {
  if (!periodMonth) return "—"
  const [y, m] = periodMonth.split("-").map(Number)
  if (!y || !m) return periodMonth
  return formatMonthYear(new Date(y, m - 1, 1))
}

/**
 * The one "cost" figure each entry type actually has — they're mutually
 * exclusive real columns, not a computed sum: rateCard (cash) for paid,
 * the linked shipment's productCost for barter (falling back to
 * productWriteOffCost if the shipment hasn't synced), commissionAmount
 * for affiliate_creator (it has no cost field of its own at all, see
 * kol-assignments-page.tsx's own notes on the Laka Focus Affi source).
 */
export function costOf(entry: KolPerformanceEntry): number | null {
  if (entry.entryType === "paid") return entry.rateCard
  if (entry.entryType === "barter") return entry.productCost ?? entry.productWriteOffCost
  return entry.commissionAmount
}

export function costLabelFor(entryType: string): string {
  if (entryType === "paid") return "Rate Card"
  if (entryType === "barter") return "Product Cost"
  return "Commission"
}

/** Product name for the "Product" column — bestSellingSku for paid/affiliate rounds, the linked shipment's productName (sent on the entry itself) otherwise. */
export function productLabelOf(entry: KolPerformanceEntry): string | null {
  return entry.bestSellingSku ?? entry.productName ?? null
}
