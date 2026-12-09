export { formatBahtCompact, formatBahtFull } from "@/shared/lib/format-baht"
export { targetedPct, targetedTotals } from "@/shared/lib/targeted-pct"

function trimZero(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s
}

/** actual / target as a percentage, or null when there's no target to measure against. */
export function achievementPct(actual: number, target: number | null): number | null {
  return target ? (actual / target) * 100 : null
}

// Flat thresholds (not day-of-month pacing — the range here is whatever
// the user picked, not necessarily a full calendar month, so there's no
// single "expected progress by day N" to pace against).
export function achievementColor(pct: number | null): string {
  if (pct === null) return "text-muted-foreground"
  if (pct >= 80) return "text-emerald-600 dark:text-emerald-400 font-bold"
  if (pct >= 60) return "text-amber-600 dark:text-amber-400 font-bold"
  return "text-red-500 font-bold"
}

export function formatPct(pct: number | null): string {
  return pct === null ? "—" : `${trimZero(pct.toFixed(1))}%`
}

export function formatHours(hours: number): string {
  const h = trimZero(hours.toFixed(1))
  return `${h} ${hours === 1 ? "hr" : "hrs"}`
}

/** "5.0x", or "—" for null (no ads expense at all, not a real 0 ROAS). */
export function formatRoas(roas: number | null): string {
  return roas === null ? "—" : `${roas.toFixed(1)}x`
}

export { diffColor, diffPct, formatDiffPct } from "@/shared/lib/date-compare"
