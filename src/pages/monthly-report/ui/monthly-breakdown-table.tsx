import type { MonthlyReportMonth } from "@/shared/api/monthly-report"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { ALL_CUSTOMIZABLE_COLUMNS, DEFAULT_COLUMNS, formatCell } from "../model/columns"
import { formatMonthFull } from "../model/months"
import { TableErrorRow } from "@/shared/ui/error-state"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

interface MonthlyBreakdownTableProps {
  /** Oldest month first. */
  months: MonthlyReportMonth[]
  visibleColumnIds?: string[]
  isLoading: boolean
  error: unknown
  onRetry?: () => void
  /** Clicking a row opens Performance with that month highlighted. */
  onMonthClick?: (periodMonth: string) => void
}

// Month stays pinned while the metric columns scroll sideways. Its
// background has to be opaque (the row stripes and hover are translucent,
// so scrolled cells would show through) — mix the same tints onto bg-card.
const STICKY_CELL = "sticky left-0 z-10 border-r border-border/60"
const STICKY_BG_EVEN = "bg-card"
const STICKY_BG_ODD = "bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-card))]"
const STICKY_BG_HOVER = "group-hover:bg-[color-mix(in_oklab,var(--color-muted)_40%,var(--color-card))]"

export function MonthlyBreakdownTable({
  months,
  visibleColumnIds = DEFAULT_COLUMNS,
  isLoading,
  error,
  onRetry,
  onMonthClick,
}: MonthlyBreakdownTableProps) {
  const activeColumns = ALL_CUSTOMIZABLE_COLUMNS.filter((col) => visibleColumnIds.includes(col.id))
  const columnCount = activeColumns.length + 1

  return (
    <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-xs">
          <thead>
            <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              <th className={`${STICKY_CELL} bg-[color-mix(in_oklab,var(--color-muted)_20%,var(--color-card))] py-4 px-5`}>
                Month
              </th>
              {activeColumns.map((col) => (
                <th key={col.id} className="py-4 px-4 text-right whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 text-[13px]">
            {isLoading ? (
              <TableSkeletonRows columns={columnCount} actionColumn={false} rows={12} />
            ) : error ? (
              <TableErrorRow columns={columnCount} error={error} fallback="Failed to load the monthly report" onRetry={onRetry} />
            ) : months.length === 0 ? (
              <TableEmptyRow columns={columnCount} title="No Monthly Data for This Brand" description="Pick another brand or year." />
            ) : (
              months.map((month, idx) => (
                <tr
                  key={month.periodMonth}
                  onClick={onMonthClick && (() => onMonthClick(month.periodMonth))}
                  onKeyDown={
                    onMonthClick &&
                    ((e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        onMonthClick(month.periodMonth)
                      }
                    })
                  }
                  tabIndex={onMonthClick ? 0 : undefined}
                  title={onMonthClick ? `View ${formatMonthFull(month.periodMonth)} in Performance` : undefined}
                  className={`group transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none ${
                    onMonthClick ? "cursor-pointer" : ""
                  } ${idx % 2 === 1 ? "bg-muted/50" : ""}`}
                >
                  <td
                    className={`${STICKY_CELL} ${idx % 2 === 1 ? STICKY_BG_ODD : STICKY_BG_EVEN} ${STICKY_BG_HOVER} py-3.5 px-5 font-normal text-foreground whitespace-nowrap transition-colors`}
                  >
                    {formatMonthFull(month.periodMonth)}
                  </td>
                  {activeColumns.map((col) => {
                    const { text, title } = formatCell(month, col)
                    return (
                      <td
                        key={col.id}
                        title={title}
                        className={`py-3.5 px-4 text-right font-normal tabular-nums whitespace-nowrap ${
                          text === "—" ? "text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {text}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
