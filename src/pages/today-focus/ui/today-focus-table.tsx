import { ChevronRight, Eye } from "lucide-react"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import type { TodayFocusRow } from "@/shared/api/today-focus"
import { useBrandName } from "@/shared/model/brands"
import {
  achievementColor,
  achievementPct,
  formatBahtCompact,
  formatBahtFull,
  formatHours,
  formatPct,
  targetedPct,
} from "../model/format"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useSort } from "@/shared/lib/use-sort"
import { SortableTh } from "@/shared/ui/sortable-th"
import { TargetHitBadge } from "@/shared/ui/target-hit-badge"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

const COLUMN_COUNT = 10

interface TodayFocusTableProps {
  rows: TodayFocusRow[]
  total: TodayFocusRow | null
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  /** Called with the brand code. */
  onSelectBrand?: (brand: string) => void
}

/** "฿2.1M / ฿2.5M", with "—" for a missing target. */
function ActualOverTarget({ actual, target }: { actual: number; target: number | null }) {
  return (
    <span title={`${formatBahtFull(actual)} / ${target === null ? "no target" : formatBahtFull(target)}`}>
      {formatBahtCompact(actual)}
      <span className="text-muted-foreground"> / {target === null ? "—" : formatBahtCompact(target)}</span>
    </span>
  )
}

/**
 * The nine metric cells, shared by brand rows and the Total footer. The
 * footer passes its own ach / budget % (counted only over brands that set
 * a target — see targetedPct) instead of dividing the raw totals.
 */
function MetricCells({ row, ach: achOverride, budgetPct: budgetOverride }: { row: TodayFocusRow; ach?: number | null; budgetPct?: number | null }) {
  const ach = achOverride !== undefined ? achOverride : achievementPct(row.mtdRevOnlineActual, row.mtdRevOnlineTarget)
  const budgetPct = budgetOverride !== undefined ? budgetOverride : row.budgetUsedPct

  return (
    <>
      <td className="py-2.5 px-3">
        <ActualOverTarget actual={row.mtdRevOnlineActual} target={row.mtdRevOnlineTarget} />
      </td>
      <td className={`py-2.5 px-3 whitespace-nowrap ${achievementColor(ach)}`}>
        {formatPct(ach)}
        <TargetHitBadge pct={ach} />
      </td>
      <td className="py-2.5 px-3" title={formatBahtFull(row.yesterdayRev)}>
        {formatBahtCompact(row.yesterdayRev)}
      </td>
      <td
        className="py-2.5 px-3"
        title={`Ads GMV ${formatBahtFull(row.mtdAdsGmv)} · Expense ${formatBahtFull(row.mtdAdsExpense)}`}
      >
        {formatBahtCompact(row.mtdAdsGmv)}
        <span className="text-muted-foreground"> / {row.mtdAdsRoas.toFixed(1)}x</span>
      </td>
      <td className="py-2.5 px-3" title={`Today ${formatBahtFull(row.affiliateLiveRevToday)}`}>
        {formatBahtCompact(row.affiliateLiveRevToday)}
        <span className="text-muted-foreground"> (MTD {formatBahtCompact(row.affiliateLiveRevMtd)})</span>
      </td>
      <td className="py-2.5 px-3" title={formatBahtFull(row.officialLiveRevToday)}>
        {formatBahtCompact(row.officialLiveRevToday)}
        <span className="text-muted-foreground"> ({formatHours(row.officialLiveHoursToday)})</span>
      </td>
      <td className="py-2.5 px-3">
        {row.kolActual}
        <span className="text-muted-foreground">/{row.kolTarget ?? "—"}</span>
      </td>
      <td
        className="py-2.5 px-3"
        title={`${formatBahtFull(row.budgetUsedAmount)} used${
          row.budgetPlanned === null ? " · no budget planned" : ` of ${formatBahtFull(row.budgetPlanned)}`
        }`}
      >
        {budgetPct === null ? (
          <span className="text-muted-foreground">{formatBahtCompact(row.budgetUsedAmount)}</span>
        ) : (
          formatPct(budgetPct)
        )}
      </td>
    </>
  )
}

export function TodayFocusTable({ rows, total, isLoading, error, onRetry, onSelectBrand }: TodayFocusTableProps) {
  const brandName = useBrandName()
  const { sorted: sortedRows, sort, toggle: toggleSort } = useSort(rows, {
    brand: (r) => brandName(r.brand),
    rev: (r) => r.mtdRevOnlineActual,
    ach: (r) => achievementPct(r.mtdRevOnlineActual, r.mtdRevOnlineTarget),
    yesterday: (r) => r.yesterdayRev,
    ads: (r) => r.mtdAdsGmv,
    affiliate: (r) => r.affiliateLiveRevToday,
    official: (r) => r.officialLiveRevToday,
    kol: (r) => r.kolActual,
    budget: (r) => r.budgetUsedAmount,
  })
  return (
    <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="sticky-first-col w-full min-w-[950px] text-left text-xs">
          <thead>
            <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              <SortableTh label="Brand" sortKey="brand" sort={sort} onSort={toggleSort} className="py-2.5 px-5" />
              <SortableTh label="MTD Rev / Target (Online)" sortKey="rev" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="MTD Ach. (Online)" sortKey="ach" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="Yesterday Rev" sortKey="yesterday" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="Ads Rev / ROAS" sortKey="ads" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="Affiliate Live Rev" sortKey="affiliate" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="Official Live Rev" sortKey="official" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="KOL / Target" sortKey="kol" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <SortableTh label="Budget Used" sortKey="budget" sort={sort} onSort={toggleSort} className="py-2.5 px-3" />
              <th className="py-2.5 px-5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 text-[13px] text-foreground">
            {isLoading ? (
              <TableSkeletonRows columns={COLUMN_COUNT} rows={7} />
            ) : error ? (
              <TableErrorRow columns={COLUMN_COUNT} error={error} fallback="Failed to load Today's Focus" onRetry={onRetry} />
            ) : rows.length === 0 ? (
              <TableEmptyRow columns={COLUMN_COUNT} title="No Brand Data for This Date" description="Pick another date to see that day's numbers." />
            ) : (
              sortedRows.map((row, idx) => (
                <tr
                  key={row.brand}
                  onClick={() => onSelectBrand?.(row.brand)}
                  className={`group cursor-pointer transition-colors hover:bg-muted/60 ${
                    idx % 2 === 1 ? "bg-muted/50" : ""
                  }`}
                >
                  <td className="py-2.5 px-5 group-hover:text-primary transition-colors">
                    {/* › slides in on row hover — says the row opens the brand's detail view. */}
                    <span className="inline-flex items-center gap-1">
                      {brandName(row.brand)}
                      <ChevronRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                    </span>
                  </td>
                  <MetricCells row={row} />
                  <td className="py-2.5 px-5">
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
              ))
            )}
          </tbody>
          {!isLoading && !error && total && rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-border/80 bg-muted/30 text-[13px] font-bold text-foreground">
                <td className="py-2.5 px-5">Total</td>
                <MetricCells
                  row={total}
                  ach={targetedPct(rows, (r) => r.mtdRevOnlineActual, (r) => r.mtdRevOnlineTarget)}
                  budgetPct={targetedPct(rows, (r) => r.budgetUsedAmount, (r) => r.budgetPlanned)}
                />
                <td className="py-2.5 px-5" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
