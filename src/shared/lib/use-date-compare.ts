import * as React from "react"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { COMPARE_OFF, resolveCompareRange, type CompareValue } from "./date-compare"

/**
 * Compare state for a page whose own date filter drives a fetch —
 * compareRange is the concrete dates to fetch for the compare side, or
 * null while Compare is off or can't resolve (no primary range picked).
 * Pass the same (debounced) range the page's main query uses, so both
 * sides refetch in step.
 */
export function useDateCompare(range: DateRangeFilterValue) {
  const [compare, setCompare] = React.useState<CompareValue>(COMPARE_OFF)
  const compareRange = React.useMemo(() => resolveCompareRange(range, compare), [range, compare])
  return { compare, setCompare, compareRange }
}
