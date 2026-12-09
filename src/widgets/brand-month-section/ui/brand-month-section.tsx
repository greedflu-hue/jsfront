import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { monthBounds, shiftMonth } from "@/shared/lib/month"
import { formatMonthYear } from "@/shared/lib/iso-date"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useBrandName } from "@/shared/model/brands"

export interface MonthFetchParams {
  brand: string
  platform?: string
  startDate: string
  endDate: string
}

const NAV_BUTTON =
  "flex size-7 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"

/**
 * The page-level ‹ Oct 2026 › pager over Official/Affiliate Live's table.
 * It lives above the table, not inside a brand group: a month with no
 * sessions has no brand groups at all, and a pager inside one would vanish
 * with them, leaving no way back.
 */
export function MonthPager({ month, onMonthChange }: { month: string; onMonthChange: (month: string) => void }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <button type="button" aria-label="Previous Month" onClick={() => onMonthChange(shiftMonth(month, -1))} className={NAV_BUTTON}>
        <ChevronLeft className="size-3.5" />
      </button>
      <span className="min-w-[76px] text-center text-sm font-bold text-foreground">
        {formatMonthYear(`${month}-01`)}
      </span>
      <button type="button" aria-label="Next Month" onClick={() => onMonthChange(shiftMonth(month, 1))} className={NAV_BUTTON}>
        <ChevronRight className="size-3.5" />
      </button>
    </div>
  )
}

interface BrandMonthSectionProps<Raw, Row> {
  /** Query-key prefix, e.g. "official-live" — shares the cache with the page's other queries. */
  queryKey: string
  fetchSessions: (params: MonthFetchParams) => Promise<Raw[]>
  brand: string
  platform?: string
  /** "YYYY-MM" — the page's MonthPager month, so every expanded brand shows the same one. */
  month: string
  /** The page's active date filter; the month's fetch is cut to it where they overlap partially. */
  range: { startDate: string; endDate: string }
  /** Map + client-side filter + sort the fetched month (status/type have no backend param). */
  select: (raw: Raw[]) => Row[]
  renderRow: (row: Row, idx: number) => React.ReactNode
  columns: number
  /** "session" / "sessions" by default. */
  noun?: string
  /** The group is collapsing — rows play their exit animation before unmounting. */
  closing?: boolean
}

// Rows slide down from the group header as it opens and back up as it closes.
const ROW_ENTER = "animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
const ROW_EXIT = "animate-out fade-out slide-out-to-top-2 duration-200 fill-mode-forwards motion-reduce:animate-none"

function withRowMotion(node: React.ReactNode, closing: boolean): React.ReactNode {
  if (!React.isValidElement<{ className?: string }>(node)) return node
  const motion = closing ? ROW_EXIT : ROW_ENTER
  return React.cloneElement(node, { className: `${node.props.className ?? ""} ${motion}` })
}

/**
 * One expanded brand group on Official/Affiliate Live: every session that
 * brand has in the page's month, fetched on demand as GET
 * ?brand=&startDate=&endDate= rather than sliced out of a page-wide list.
 */
export function BrandMonthSection<Raw, Row>({
  queryKey,
  fetchSessions,
  brand,
  platform,
  month,
  range,
  select,
  renderRow,
  columns,
  noun = "session",
  closing = false,
}: BrandMonthSectionProps<Raw, Row>) {
  const brandName = useBrandName()
  // The month's own bounds, narrowed to the date filter where it cuts
  // into this month.
  const bounds = monthBounds(month)
  const params: MonthFetchParams = {
    brand,
    platform,
    startDate: range.startDate && range.startDate > bounds.startDate ? range.startDate : bounds.startDate,
    endDate: range.endDate && range.endDate < bounds.endDate ? range.endDate : bounds.endDate,
  }
  // No keepPreviousData: last month's rows under this month's label would
  // read as this month's — a skeleton is the honest in-between.
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [queryKey, params],
    queryFn: () => fetchSessions(params),
  })
  const rows = React.useMemo(() => (data ? select(data) : []), [data, select])
  const label = formatMonthYear(`${month}-01`)

  if (isLoading) return <TableSkeletonRows columns={columns} rows={3} />
  if (isError) {
    return <TableErrorRow columns={columns} error={error} fallback={`Failed to load ${brandName(brand)}'s ${label} sessions`} onRetry={() => refetch()} />
  }
  if (rows.length === 0) {
    return (
      <tr className={`border-b border-border/40 ${closing ? ROW_EXIT : ROW_ENTER}`}>
        <td colSpan={columns} className="py-4 text-center text-xs text-muted-foreground">
          No {noun}s in {label}
        </td>
      </tr>
    )
  }
  return <>{rows.map((row, idx) => withRowMotion(renderRow(row, idx), closing))}</>
}
