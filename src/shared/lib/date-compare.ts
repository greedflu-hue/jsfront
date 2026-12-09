import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { parseIsoDate, toIsoDate } from "./iso-date"

export type CompareMode = "previous_period" | "previous_year" | "custom"

export interface CompareValue {
  /** null = compare off. */
  mode: CompareMode | null
  /** Only meaningful when mode is "custom". */
  customStartDate: string
  customEndDate: string
}

export const COMPARE_OFF: CompareValue = { mode: null, customStartDate: "", customEndDate: "" }

export const COMPARE_MODE_OPTIONS: { value: CompareMode; label: string }[] = [
  { value: "previous_period", label: "Previous Period" },
  { value: "previous_year", label: "Previous Year" },
  { value: "custom", label: "Custom" },
]

export function compareModeLabel(mode: CompareMode | null): string | undefined {
  return COMPARE_MODE_OPTIONS.find((o) => o.value === mode)?.label
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// Feb 29 → Feb 28 of the year before, rather than setFullYear's roll-over
// into Mar 1.
function minusOneYear(date: Date): Date {
  const d = new Date(date.getFullYear() - 1, date.getMonth(), 1)
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(date.getDate(), lastDay))
  return d
}

/**
 * The concrete dates a Compare setting stands for, worked out client-side
 * so any date-filtered page can fetch its compare range with the same
 * endpoint it already uses (only the Dashboard has a backend compareMode).
 * Previous period/year need a primary range to be relative to — with no
 * range picked ("all dates") there's nothing to compare, so null.
 */
export function resolveCompareRange(
  range: DateRangeFilterValue,
  compare: CompareValue
): DateRangeFilterValue | null {
  if (compare.mode === null) return null
  if (compare.mode === "custom") {
    if (!compare.customStartDate || !range.startDate) return null
    return { startDate: compare.customStartDate, endDate: compare.customEndDate || compare.customStartDate }
  }
  const start = parseIsoDate(range.startDate)
  const end = parseIsoDate(range.endDate || range.startDate)
  if (!start || !end) return null
  if (compare.mode === "previous_year") {
    return { startDate: toIsoDate(minusOneYear(start)), endDate: toIsoDate(minusOneYear(end)) }
  }
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
  const compareEnd = addDays(start, -1)
  return { startDate: toIsoDate(addDays(compareEnd, -(days - 1))), endDate: toIsoDate(compareEnd) }
}

/** Whether an ISO date falls inside a range — an unset bound is open-ended. */
export function isInRange(date: string | null | undefined, range: DateRangeFilterValue): boolean {
  if (!date) return false
  if (range.startDate && date < range.startDate) return false
  if (range.endDate && date > range.endDate) return false
  return true
}

function trimZero(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s
}

/**
 * % change of `current` vs `compare` (a Compare-mode figure, e.g. the
 * previous period's revenue) — null when either side is null (nothing to
 * diff against/from, e.g. ROAS with no ads expense) or when `compare` is
 * 0, since a % change off a zero base is undefined rather than
 * meaningfully "infinite".
 */
export function diffPct(current: number | null, compare: number | null): number | null {
  if (current === null || compare === null || compare === 0) return null
  return ((current - compare) / compare) * 100
}

/** "+12.4%" / "-8.8%", or "—" for a null (undefined) diff. */
export function formatDiffPct(pct: number | null): string {
  if (pct === null) return "—"
  return `${pct > 0 ? "+" : pct < 0 ? "-" : "±"}${trimZero(Math.abs(pct).toFixed(1))}%`
}

export function diffColor(pct: number | null): string {
  if (pct === null) return "text-muted-foreground"
  if (pct > 0) return "text-emerald-600 dark:text-emerald-400"
  if (pct < 0) return "text-red-500 dark:text-red-400"
  return "text-muted-foreground"
}
