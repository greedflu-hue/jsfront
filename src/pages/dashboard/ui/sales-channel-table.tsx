import * as React from "react"
import { Eye } from "lucide-react"
import type { DashboardBrandRow } from "@/shared/api/dashboard-overview"
import {
  achievementColor,
  achievementPct,
  diffColor,
  diffPct,
  formatBahtCompact,
  formatBahtFull,
  formatDiffPct,
  formatHours,
  formatPct,
  formatRoas,
  targetedPct,
} from "../model/format"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useSort } from "@/shared/lib/use-sort"
import { SortableTh } from "@/shared/ui/sortable-th"
import { TargetHitBadge } from "@/shared/ui/target-hit-badge"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { useBrandName } from "@/shared/model/brands"

const COLUMN_COUNT = 9

/** "฿2.1M / ฿2.5M", with "—" for a missing target. */
function ActualOverTarget({ actual, target }: { actual: number; target: number | null }) {
  return (
    <span title={`${formatBahtFull(actual)} / ${target === null ? "no target" : formatBahtFull(target)}`}>
      {formatBahtCompact(actual)}
      <span className="text-muted-foreground"> / {target === null ? "—" : formatBahtCompact(target)}</span>
    </span>
  )
}

/** "+12.4%" badge under a cell's main value — omits itself when there's no compare row to diff against. */
function DiffCaption({ current, compare }: { current: number; compare: number | undefined }) {
  if (compare === undefined) return null
  const pct = diffPct(current, compare)
  return <div className={`text-[11px] font-semibold ${diffColor(pct)}`}>{formatDiffPct(pct)}</div>
}

export function SalesChannelTable({
  rows,
  total,
  compareRows = null,
  compareTotal = null,
  isLoading,
  error,
  onRetry,
  selectedBrand = "all",
  onSelectBrand,
}: {
  rows: DashboardBrandRow[]
  total: DashboardBrandRow | null
  /** Per-brand rows for the active Compare range, null when Compare is off. */
  compareRows?: DashboardBrandRow[] | null
  compareTotal?: DashboardBrandRow | null
  isLoading: boolean
  error: unknown
  /** Re-runs the failed query from the error row's Try Again. */
  onRetry?: () => void
  selectedBrand?: string
  onSelectBrand?: (brand: string) => void
}) {
  const brandName = useBrandName()
  const displayData = React.useMemo(() => {
    if (!selectedBrand || selectedBrand === "all") return rows
    return rows.filter((row) => row.brand.toLowerCase() === selectedBrand.toLowerCase())
  }, [rows, selectedBrand])
  // Total row's % of target counts only brands that set one (see
  // targetedPct) — always across every brand, like the Total itself.
  const totalAch = targetedPct(rows, (r) => r.revOnlineActual, (r) => r.revOnlineTarget)
  const totalBudgetPct = targetedPct(rows, (r) => r.budgetUsedAmount, (r) => r.budgetPlanned)
  const { sorted: sortedRows, sort, toggle: toggleSort } = useSort(displayData, {
    brand: (r) => brandName(r.brand),
    rev: (r) => r.revOnlineActual,
    ach: (r) => achievementPct(r.revOnlineActual, r.revOnlineTarget),
    ads: (r) => r.adsGmv,
    affiliate: (r) => r.affiliateLiveRev,
    official: (r) => r.officialLiveRev,
    kol: (r) => r.kolActual,
    budget: (r) => r.budgetUsedAmount,
  })

  // Matched by brand code — current and compare cover the same brand set
  // (both come from the same active-brands query), just different ranges.
  const compareByBrand = React.useMemo(() => {
    const map = new Map<string, DashboardBrandRow>()
    for (const r of compareRows ?? []) map.set(r.brand, r)
    return map
  }, [compareRows])

  return (
    <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="sticky-first-col w-full min-w-[950px] text-left text-xs">
          <thead>
            <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              <SortableTh label="Brand" sortKey="brand" sort={sort} onSort={toggleSort} className="py-2.5 px-5" />
              <SortableTh label="Rev / Target (Online)" sortKey="rev" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="Ach. (Online)" sortKey="ach" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="Ads Rev / ROAS" sortKey="ads" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="Affiliate Live Rev" sortKey="affiliate" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="Official Live Rev" sortKey="official" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="KOL / Target" sortKey="kol" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <SortableTh label="Budget Used" sortKey="budget" sort={sort} onSort={toggleSort} className="py-2.5 px-4" />
              <th className="py-2.5 px-5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 text-[13px] text-foreground">
            {isLoading ? (
              <TableSkeletonRows columns={COLUMN_COUNT} rows={7} />
            ) : error ? (
              <TableErrorRow columns={COLUMN_COUNT} error={error} fallback="Failed to load Dashboard" onRetry={onRetry} />
            ) : displayData.length === 0 ? (
              <TableEmptyRow columns={COLUMN_COUNT} title="No Brand Data for This Date Range" description="Try a wider date range." />
            ) : (
              sortedRows.map((row, idx) => {
                const ach = achievementPct(row.revOnlineActual, row.revOnlineTarget)
                const cmp = compareByBrand.get(row.brand)
                return (
                  <tr
                    key={row.brand}
                    onClick={() => onSelectBrand?.(row.brand)}
                    className={`transition-colors hover:bg-muted/40 cursor-pointer ${
                      idx % 2 === 1 ? "bg-muted/50" : ""
                    }`}
                  >
                    <td className="py-2.5 px-5 font-normal text-foreground">{brandName(row.brand)}</td>
                    <td className="py-2.5 px-4 font-normal text-foreground">
                      <ActualOverTarget actual={row.revOnlineActual} target={row.revOnlineTarget} />
                      <DiffCaption current={row.revOnlineActual} compare={cmp?.revOnlineActual} />
                    </td>
                    <td className={`py-2.5 px-4 font-normal whitespace-nowrap ${achievementColor(ach)}`}>
                      {formatPct(ach)}
                      <TargetHitBadge pct={ach} />
                    </td>
                    <td
                      className="py-2.5 px-4 font-normal text-foreground"
                      title={`Ads GMV ${formatBahtFull(row.adsGmv)} · Expense ${formatBahtFull(row.adsExpense)}`}
                    >
                      {formatBahtCompact(row.adsGmv)}
                      <span className="text-muted-foreground"> / {formatRoas(row.adsRoas)}</span>
                      <DiffCaption current={row.adsGmv} compare={cmp?.adsGmv} />
                    </td>
                    <td className="py-2.5 px-4 font-normal text-foreground" title={formatBahtFull(row.affiliateLiveRev)}>
                      {formatBahtCompact(row.affiliateLiveRev)}
                      <DiffCaption current={row.affiliateLiveRev} compare={cmp?.affiliateLiveRev} />
                    </td>
                    <td className="py-2.5 px-4 font-normal text-foreground" title={formatBahtFull(row.officialLiveRev)}>
                      {formatBahtCompact(row.officialLiveRev)}
                      <span className="text-muted-foreground"> ({formatHours(row.officialLiveHours)})</span>
                      <DiffCaption current={row.officialLiveRev} compare={cmp?.officialLiveRev} />
                    </td>
                    <td className="py-2.5 px-4 font-normal text-foreground">
                      {row.kolActual}
                      <span className="text-muted-foreground">/{row.kolTarget ?? "—"}</span>
                      <DiffCaption current={row.kolActual} compare={cmp?.kolActual} />
                    </td>
                    <td
                      className="py-2.5 px-4 font-normal text-foreground"
                      title={`${formatBahtFull(row.budgetUsedAmount)} used${
                        row.budgetPlanned === null ? " · no budget planned" : ` of ${formatBahtFull(row.budgetPlanned)}`
                      }`}
                    >
                      {row.budgetUsedPct === null ? (
                        <span className="text-muted-foreground">{formatBahtCompact(row.budgetUsedAmount)}</span>
                      ) : (
                        formatPct(row.budgetUsedPct)
                      )}
                      <DiffCaption current={row.budgetUsedAmount} compare={cmp?.budgetUsedAmount} />
                    </td>
                    <td className="py-2.5 px-5 font-normal">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectBrand?.(row.brand)
                        }}
                        title="View Details"
                        className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                      >
                        <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
          {!isLoading && !error && total && (
            <tfoot>
              <tr className="border-t-2 border-border/80 bg-muted/30 text-[13px] font-bold">
                <td className="py-2.5 px-5 text-foreground">{total.brand}</td>
                <td className="py-2.5 px-4 text-foreground">
                  <ActualOverTarget actual={total.revOnlineActual} target={total.revOnlineTarget} />
                  <DiffCaption current={total.revOnlineActual} compare={compareTotal?.revOnlineActual} />
                </td>
                <td className={`py-2.5 px-4 whitespace-nowrap ${achievementColor(totalAch)}`}>
                  {formatPct(totalAch)}
                  <TargetHitBadge pct={totalAch} />
                </td>
                <td className="py-2.5 px-4 text-foreground">
                  {formatBahtCompact(total.adsGmv)}
                  <span className="text-muted-foreground"> / {formatRoas(total.adsRoas)}</span>
                  <DiffCaption current={total.adsGmv} compare={compareTotal?.adsGmv} />
                </td>
                <td className="py-2.5 px-4 text-foreground">
                  {formatBahtCompact(total.affiliateLiveRev)}
                  <DiffCaption current={total.affiliateLiveRev} compare={compareTotal?.affiliateLiveRev} />
                </td>
                <td className="py-2.5 px-4 text-foreground">
                  {formatBahtCompact(total.officialLiveRev)}
                  <span className="text-muted-foreground"> ({formatHours(total.officialLiveHours)})</span>
                  <DiffCaption current={total.officialLiveRev} compare={compareTotal?.officialLiveRev} />
                </td>
                <td className="py-2.5 px-4 text-foreground">
                  {total.kolActual}
                  <span className="text-muted-foreground">/{total.kolTarget ?? "—"}</span>
                  <DiffCaption current={total.kolActual} compare={compareTotal?.kolActual} />
                </td>
                <td className="py-2.5 px-4 text-foreground">
                  {totalBudgetPct === null ? formatBahtCompact(total.budgetUsedAmount) : formatPct(totalBudgetPct)}
                  <DiffCaption current={total.budgetUsedAmount} compare={compareTotal?.budgetUsedAmount} />
                </td>
                <td className="py-2.5 px-5" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
