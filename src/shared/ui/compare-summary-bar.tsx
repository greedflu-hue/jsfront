import { ArrowLeftRight } from "lucide-react"
import { Skeleton } from "@/shared/ui/skeleton"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { formatDisplayDate } from "@/shared/lib/iso-date"
import { compareModeLabel, diffColor, diffPct, formatDiffPct, type CompareMode } from "@/shared/lib/date-compare"

export interface CompareMetric {
  label: string
  current: number | null
  compare: number | null
  format: (value: number) => string
}

/** "+12.4%" caption for one figure vs its compare-range counterpart — renders nothing while compare is off (compare undefined). */
export function DiffBadge({
  current,
  compare,
  className = "",
}: {
  current: number | null
  compare: number | null | undefined
  className?: string
}) {
  if (compare === undefined) return null
  const pct = diffPct(current, compare)
  return <span className={`text-[11px] font-semibold ${diffColor(pct)} ${className}`}>{formatDiffPct(pct)}</span>
}

function rangeText(range: DateRangeFilterValue): string {
  return range.endDate && range.endDate !== range.startDate
    ? `${formatDisplayDate(range.startDate)} – ${formatDisplayDate(range.endDate)}`
    : formatDisplayDate(range.startDate)
}

/**
 * The Compare readout every date-filtered page shows once a compare range
 * is active: which exact dates are being compared (a mode name like
 * "Previous Period" alone doesn't say), and each headline total with its
 * %-diff against the compare range.
 */
export function CompareSummaryBar({
  range,
  compareRange,
  mode,
  metrics,
  isLoading,
}: {
  range: DateRangeFilterValue
  compareRange: DateRangeFilterValue
  mode: CompareMode | null
  metrics: CompareMetric[]
  isLoading?: boolean
}) {
  const modeLabel = compareModeLabel(mode)
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-primary">
        <ArrowLeftRight className="size-3.5 shrink-0" />
        <span>
          Comparing {rangeText(range)} vs {rangeText(compareRange)}
          {modeLabel ? ` (${modeLabel})` : ""}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-lg border border-border/70 bg-card px-3 py-2 shadow-xs">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{m.label}</div>
            {isLoading ? (
              <>
                <Skeleton className="mt-1.5 h-4 w-20" />
                <Skeleton className="mt-1.5 h-2.5 w-12" />
              </>
            ) : (
              <>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-base font-bold text-foreground">
                    {m.current !== null ? m.format(m.current) : "—"}
                  </span>
                  <DiffBadge current={m.current} compare={m.compare} />
                </div>
                <div className="text-[10px] text-muted-foreground">
                  vs {m.compare !== null ? m.format(m.compare) : "—"}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
