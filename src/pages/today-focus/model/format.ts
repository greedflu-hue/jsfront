export { formatBahtCompact, formatBahtFull } from "@/shared/lib/format-baht"
export { targetedPct } from "@/shared/lib/targeted-pct"

function trimZero(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s
}

/** actual / target as a percentage, or null when there's no target to measure against. */
export function achievementPct(actual: number, target: number | null): number | null {
  return target ? (actual / target) * 100 : null
}

// Same thresholds the mock data's colors implied: on track ≥ 80%, at risk
// ≥ 60%, behind below that.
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
