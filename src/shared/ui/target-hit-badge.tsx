import { Trophy } from "lucide-react"

// Small trophy next to an achievement % once it reaches 100% of target —
// pops in on mount so a brand that just crossed the line stands out.
export function TargetHitBadge({ pct }: { pct: number | null }) {
  if (pct === null || pct < 100) return null
  return (
    <span
      title="Target Reached"
      aria-label="Target Reached"
      className="ml-1.5 inline-flex size-5 translate-y-[-1px] items-center justify-center rounded-full bg-amber-100 align-middle text-amber-600 animate-in zoom-in-50 spin-in-12 duration-800 dark:bg-amber-950/40 dark:text-amber-400"
    >
      <Trophy className="size-3" />
    </span>
  )
}
