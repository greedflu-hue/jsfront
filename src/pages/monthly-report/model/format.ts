function trimZero(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s
}

/**
 * % change of `current` vs `compare` (e.g. last month, or the same month a
 * year ago) — null when `compare` is 0, since a % change off a zero base
 * is undefined rather than meaningfully "infinite".
 */
export function diffPct(current: number, compare: number): number | null {
  if (compare === 0) return null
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
