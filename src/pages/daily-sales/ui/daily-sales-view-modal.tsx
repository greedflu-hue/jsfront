import type * as React from "react"
import { X, TrendingUp, DollarSign } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { formatCurrency } from "@/shared/lib/format-currency"
import { fetchDailySalesBreakdown, type DailySalesBreakdown } from "@/shared/api/daily-sales"
import type { DailySalesEntry } from "../model/types"
import { formatShortDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useBrandName } from "@/shared/model/brands"

interface DailySalesViewModalProps {
  isOpen: boolean
  entry: DailySalesEntry | null
  onClose: () => void
}

// "—" while loading, on fetch failure, or for a true zero — this modal has
// no way to tell "no data for this cell" apart from "really zero", so it
// shows the dash for both rather than claim precision it doesn't have.
function money(value: number | undefined): string {
  if (value === undefined || value === 0) return "—"
  return `฿${formatCurrency(value)}`
}

function roasText(expense: number | undefined, gmv: number | undefined): string {
  if (!expense) return "—"
  return `${((gmv ?? 0) / expense).toFixed(2)}x`
}

// Awareness channels (Meta, TikTok) buy impressions, not sales — CPM
// (cost per 1,000 impressions) is their equivalent of ROAS, same metric
// the entry form shows for these two (see daily-sales-entry-modal.tsx's
// getCpmText). Reused as the "GMV"/"ROAS" cells' content for those two
// rows below rather than adding a second table just for them.
function impressions(value: number | undefined): string {
  if (value === undefined || value === 0) return "—"
  return value.toLocaleString()
}

function cpmText(expense: number | undefined, impr: number | undefined): string {
  if (!expense || !impr) return "—"
  return `฿${((expense / impr) * 1000).toFixed(2)}`
}

// Required (numeric) fields only — thaimart/unallocated are optional and shown on their own.
type BreakdownKey = Exclude<keyof DailySalesBreakdown, "thaimart" | "unallocated">

// Sales platforms come from the breakdown's own field names —
// "<platform>Normal" / "<platform>OfficialLive" / "<platform>AffiliateLive"
// — so whatever platforms the API returns get a card in every section,
// with no list to keep in sync here. Known ones get a nicer name and their
// usual dot colour; anything new falls back to a capitalised code and grey.
const SALES_FIELD = /^([a-z][a-zA-Z0-9]*?)(Normal|OfficialLive|AffiliateLive)$/
const PLATFORM_LOOK: Record<string, { label: string; dot: string }> = {
  shopee: { label: "Shopee", dot: "#f97316" },
  lazada: { label: "Lazada", dot: "#6366f1" },
  tiktok: { label: "TikTok", dot: "#06b6d4" },
}

interface PlatformSales {
  code: string
  label: string
  dot: string
  normal?: number
  officialLive?: number
  affiliateLive?: number
}

function platformsFrom(breakdown: DailySalesBreakdown | undefined): PlatformSales[] {
  if (!breakdown) return []
  const byCode = new Map<string, PlatformSales>()
  for (const [key, value] of Object.entries(breakdown)) {
    const match = SALES_FIELD.exec(key)
    if (!match || typeof value !== "number") continue
    const [, code, kind] = match
    const look = PLATFORM_LOOK[code] ?? { label: code.charAt(0).toUpperCase() + code.slice(1), dot: "#94a3b8" }
    const platform = byCode.get(code) ?? { code, ...look }
    if (kind === "Normal") platform.normal = value
    else if (kind === "OfficialLive") platform.officialLive = value
    else platform.affiliateLive = value
    byCode.set(code, platform)
  }
  return [...byCode.values()]
}

/** Placeholder cards while the breakdown loads — we don't know the platforms yet. */
const LOADING_CARDS = 3

// "sales" rows read Expense / GMV / ROAS; "awareness" rows buy reach, so the
// same two cells hold Impressions / CPM instead.
interface AdRow {
  label: string
  kind: "sales" | "awareness"
  expense: BreakdownKey
  result: BreakdownKey
}

// Same platforms, order and names as the team's Daily Sales Report sheet
// ("Ads" columns): a platform row and its campaign types under it.
// `total` mirrors the sheet's "Total Result" columns — "sum" adds the rows
// up the way the sheet does (every row's expense, only sales rows' GMV),
// since the API drops the Shopee/TikTok rollup channels. Meta has no total
// in the sheet, so its row is just a heading; Lazada is a single channel.
const AD_GROUPS: { platform: string; total?: "sum" | { expense: BreakdownKey; result: BreakdownKey }; rows: AdRow[] }[] = [
  {
    platform: "Meta",
    rows: [
      { label: "CPAS", kind: "sales", expense: "metaCpasExpense", result: "metaCpasGmv" },
      { label: "Awareness", kind: "awareness", expense: "metaAwarenessExpense", result: "metaAwarenessImpr" },
    ],
  },
  {
    platform: "Shopee",
    total: "sum",
    rows: [
      { label: "All CPC Ads", kind: "sales", expense: "shopeeAdsCpcExpense", result: "shopeeAdsCpcGmv" },
      { label: "Search Brand Ads", kind: "sales", expense: "shopeeAdsSearchExpense", result: "shopeeAdsSearchGmv" },
      { label: "Live Ads", kind: "sales", expense: "shopeeAdsLiveExpense", result: "shopeeAdsLiveGmv" },
    ],
  },
  {
    platform: "Lazada",
    total: { expense: "lazadaAdsExpense", result: "lazadaAdsGmv" },
    rows: [],
  },
  {
    platform: "TikTok",
    total: "sum",
    rows: [
      { label: "Awareness", kind: "awareness", expense: "tiktokAdsAwarenessExpense", result: "tiktokAdsAwarenessImpr" },
      { label: "Product GMV Max", kind: "sales", expense: "tiktokAdsGmvMaxExpense", result: "tiktokAdsGmvMaxGmv" },
      { label: "Live GMV Max", kind: "sales", expense: "tiktokAdsLiveGmvMaxExpense", result: "tiktokAdsLiveGmvMaxGmv" },
    ],
  },
]

function SectionHeading({ number, title }: { number: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-5.5 items-center justify-center rounded-full bg-muted font-bold text-xs text-foreground">
        {number}
      </span>
      <h3 className="text-sm font-bold tracking-tight text-foreground">{title}</h3>
    </div>
  )
}

/** One platform's amount — Totals GMV and Normal Sales cards. */
function AmountCard({ label, dot, value }: { label: string; dot: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs transition-all hover:border-primary/30">
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full" style={{ backgroundColor: dot }} />
        <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">{label}</span>
      </div>
      <p className="mt-2 text-lg font-bold text-foreground">{value}</p>
    </div>
  )
}

function AmountCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs">
      <span data-slot="skeleton" className="block h-3 w-16 animate-pulse rounded-md bg-muted" />
      <span data-slot="skeleton" className="mt-3 block h-5 w-24 animate-pulse rounded-md bg-muted" />
    </div>
  )
}

export function DailySalesViewModal({
  isOpen,
  entry,
  onClose,
}: DailySalesViewModalProps) {
  const brandName = useBrandName()
  useEscapeKey(isOpen, onClose)
  // Fetched per (brand, date) only while the modal is open — GET
  // /daily-sales/breakdown splits the same rows the list's GET /daily-sales
  // sums away, by platform/category/ad_channel.
  const { data: breakdown, isLoading: isBreakdownLoading } = useQuery({
    queryKey: ["daily-sales-breakdown", entry?.brandCode, entry?.date],
    queryFn: () => fetchDailySalesBreakdown(entry!.brandCode, entry!.date),
    enabled: isOpen && !!entry,
  })

  if (!isOpen || !entry) return null

  // Breakdown figures show a skeleton bar until GET /daily-sales/breakdown lands.
  // A <span>, not <Skeleton> (a <div>): these sit inside <p> value cells,
  // where a <div> is invalid HTML and React logs a hydration error.
  const show = (text: React.ReactNode) =>
    isBreakdownLoading ? (
      <span data-slot="skeleton" className="inline-block h-4 w-16 animate-pulse rounded-md bg-muted align-middle" />
    ) : (
      text
    )

  const platforms = platformsFrom(breakdown)
  const formattedDate = formatShortDate(entry.date)

  const blendedRoas = entry.roas.replace("x", "")

  // Total Ads Summary banner uses the entry's own blended totals rather
  // than re-summing the breakdown table below (same figure either way now
  // that the table below has a row for every non-rollup ad_channel).
  const numExpense = parseFloat(entry.adsExpense.replace(/[^\d.]/g, "")) || 0
  const numAdsGmv = parseFloat(entry.adsGmv.replace(/[^\d.]/g, "")) || 0

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-8 py-5 bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs">
              <DollarSign className="size-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  View Entry
                </h2>
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {brandName(entry.brand)}
                </span>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mt-0.5">
                Submitted performance records for {formattedDate}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Scrollable Content Body with Generous Whitespace */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col gap-8 [scrollbar-width:thin]">
          {/* Top 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Total GMV
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {entry.gmv}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Ads Expense
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {entry.adsExpense}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Ads Revenue
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {entry.adsGmv}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4.5 shadow-xs transition-all hover:border-emerald-500/40">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Blended ROAS
                </span>
                <TrendingUp className="size-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-500 tracking-tight">
                {blendedRoas}x
              </p>
            </div>
          </div>

          {/* Section 1: Totals GMV — first block of the Daily Sales Report
              sheet. Each platform's total is its Normal Basket + Official
              Live + Affiliate Live (the team's definition), plus a Thaimart
              card when the API reports it. Total GMV above also counts
              unallocated sales, so these can add up to less. */}
          <div className="flex flex-col gap-3.5">
            <SectionHeading number={1} title="Totals GMV" />
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
              {isBreakdownLoading
                ? Array.from({ length: LOADING_CARDS }, (_, i) => <AmountCardSkeleton key={i} />)
                : platforms.map((p) => (
                    <AmountCard
                      key={p.code}
                      label={p.label}
                      dot={p.dot}
                      value={money((p.normal ?? 0) + (p.officialLive ?? 0) + (p.affiliateLive ?? 0))}
                    />
                  ))}
              {!isBreakdownLoading && breakdown?.thaimart !== undefined && (
                <AmountCard label="Thaimart" dot="#e11d48" value={money(breakdown.thaimart)} />
              )}
            </div>
          </div>

          {/* Section 2: Normal Sales (Basket) */}
          <div className="flex flex-col gap-3.5">
            <SectionHeading number={2} title="Normal Sales (Basket)" />
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
              {isBreakdownLoading
                ? Array.from({ length: LOADING_CARDS }, (_, i) => <AmountCardSkeleton key={i} />)
                : platforms
                    .filter((p) => p.normal !== undefined)
                    .map((p) => <AmountCard key={p.code} label={p.label} dot={p.dot} value={money(p.normal)} />)}
            </div>
          </div>

          {/* Section 3: Official Live & Affiliate Live — a card per platform
              the API reports live sales for. */}
          <div className="flex flex-col gap-3.5">
            <SectionHeading number={3} title="Official Live / Affiliate Live" />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
              {(isBreakdownLoading
                ? Array.from({ length: 2 }, (_, i): PlatformSales => ({ code: `loading-${i}`, label: "", dot: "transparent" }))
                : platforms.filter((p) => p.officialLive !== undefined || p.affiliateLive !== undefined)
              ).map((p) => (
                <div key={p.code} className="rounded-2xl border border-border/70 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                  <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                    <span className="size-2 rounded-full" style={{ backgroundColor: p.dot }} />
                    <span className="text-xs font-bold text-foreground">{show(`${p.label} Live Stream`)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">Official Live</span>
                      <p className="mt-0.5 text-base font-bold text-foreground">{show(money(p.officialLive))}</p>
                    </div>
                    <div>
                      <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">Affiliate Live</span>
                      <p className="mt-0.5 text-base font-bold text-foreground">{show(money(p.affiliateLive))}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Ads Breakdown */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-5.5 items-center justify-center rounded-full bg-muted font-bold text-xs text-foreground">
                  4
                </span>
                <h3 className="text-sm font-bold tracking-tight text-foreground">
                  Ads Breakdown
                </h3>
              </div>
            </div>

            {/* Grouped by platform like the Daily Sales Report sheet — see
                AD_GROUPS. Platform rows carry the sheet's subtotal; awareness
                rows show Impressions / CPM in the GMV / ROAS cells. */}
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 px-5">Campaign Type</th>
                    <th className="py-3 px-5 text-right">Expense</th>
                    <th className="py-3 px-5 text-right">GMV</th>
                    <th className="py-3 px-5 text-right">ROAS</th>
                  </tr>
                </thead>
                {AD_GROUPS.map((group) => {
                  const total =
                    group.total === "sum"
                      ? breakdown && {
                          expense: group.rows.reduce((sum, r) => sum + breakdown[r.expense], 0),
                          result: group.rows.filter((r) => r.kind === "sales").reduce((sum, r) => sum + breakdown[r.result], 0),
                        }
                      : group.total && breakdown && { expense: breakdown[group.total.expense], result: breakdown[group.total.result] }
                  const hasTotal = group.total !== undefined
                  return (
                    <tbody key={group.platform} className="border-t border-border/80 first-of-type:border-t-0">
                      {/* Platform row — tinted and bold so it reads as a heading
                          with its subtotal; its campaign types sit lighter
                          underneath. */}
                      <tr className="bg-muted/40 text-[13px] font-bold text-foreground tabular-nums">
                        <td className="py-3 px-5">{group.platform}</td>
                        <td className="py-3 px-5 text-right">{hasTotal ? show(money(total?.expense)) : ""}</td>
                        <td className="py-3 px-5 text-right">{hasTotal ? show(money(total?.result)) : ""}</td>
                        <td className="py-3 px-5 text-right">{hasTotal ? show(roasText(total?.expense, total?.result)) : ""}</td>
                      </tr>
                      {group.rows.map((row) => {
                        const expense = breakdown?.[row.expense]
                        const result = breakdown?.[row.result]
                        const isAwareness = row.kind === "awareness"
                        const resultText = isAwareness ? impressions(result) : money(result)
                        const ratioText = isAwareness ? cpmText(expense, result) : roasText(expense, result)
                        return (
                          <tr key={row.label} className="text-[12.5px] font-normal tabular-nums">
                            <td className="py-2.5 pr-5 pl-10 text-muted-foreground">{row.label}</td>
                            <td className="py-2.5 px-5 text-right text-muted-foreground">{show(money(expense))}</td>
                            <td className="py-2.5 px-5 text-right text-foreground/80">
                              {show(resultText)}
                            </td>
                            <td className="py-2.5 px-5 text-right text-foreground/80">
                              {show(ratioText)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  )
                })}
              </table>

              {/* Total Banner — the entry's real totals (not broken down by
                  platform, since the API doesn't split ads spend that way). */}
              <div className="flex flex-wrap items-center justify-between border-t border-border/80 bg-muted/40 px-5 py-3.5 text-xs">
                <span className="font-bold text-muted-foreground uppercase tracking-wide text-[11px]">
                  Total Ads Summary
                </span>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <span className="text-muted-foreground">Expense: <span className="text-foreground">฿{formatCurrency(numExpense)}</span></span>
                  <span className="text-muted-foreground">GMV: <span className="text-foreground">฿{formatCurrency(numAdsGmv)}</span></span>
                  <span className="text-emerald-500 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">ROAS: {blendedRoas}x</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-end gap-3 border-t border-border/80 px-8 py-4 bg-card">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 cursor-pointer items-center rounded-xl border border-border/80 bg-card px-5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
