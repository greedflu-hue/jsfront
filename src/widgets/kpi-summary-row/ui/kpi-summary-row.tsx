import * as React from "react"
import { Wallet, TrendingUp, TrendingDown, CreditCard, Users, type LucideIcon } from "lucide-react"
import type { DashboardBrandRow } from "@/shared/api/dashboard-overview"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import { Skeleton } from "@/shared/ui/skeleton"
import { useCountUp } from "@/shared/lib/use-count-up"
import { burstConfetti, onceToday } from "@/shared/lib/fun"
import { tf, usePlayful } from "@/shared/lib/playful"
import { Sparkline } from "@/shared/ui/sparkline"
import { diffPct, formatDiffPct, formatRoas, targetedTotals } from "@/pages/dashboard/model/format"

/** Day-by-day series behind the sparklines; every array lines up with `labels`. */
export interface KpiTrends {
  labels: string[]
  revenue: number[]
  /** null on days with no ad spend. */
  roas: (number | null)[]
  /** Running total of ad spend, so the line shows the budget being used up. */
  budgetCumulative: number[]
}

type KpiCard = {
  label: string
  value: string
  // When set, the value counts up to `to` and is drawn with `format`
  // instead of the static `value` string.
  countUp?: { to: number; format: (n: number) => string }
  caption: string
  icon: LucideIcon
  accent: "blue" | "emerald" | "amber" | "violet"
  progress?: number // 0-100, omit to skip the progress bar
  trend?: "up" | "down"
  spark?: { values: (number | null)[]; format: (n: number) => string; reference?: number | null }
  // Set whenever a Compare range is active (any card can carry one, not
  // just ROAS) — renders as a "+X%"/"-X%" badge next to the trend icon.
  diffPct?: number | null
}

const ACCENT_CLASSES: Record<KpiCard["accent"], { badge: string; bar: string; line: string }> = {
  blue: {
    badge: "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400",
    bar: "bg-blue-500",
    line: "text-blue-500",
  },
  emerald: {
    badge: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
    bar: "bg-emerald-500",
    line: "text-emerald-500",
  },
  amber: {
    badge: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400",
    bar: "bg-amber-500",
    line: "text-amber-500",
  },
  violet: {
    badge: "bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400",
    bar: "bg-violet-500",
    line: "text-violet-500",
  },
}

function buildCards(
  total: DashboardBrandRow,
  brands: DashboardBrandRow[],
  compareTotal: DashboardBrandRow | null,
  trends: KpiTrends | null,
  roasReference: number | null,
): KpiCard[] {
  // % of target from only the brands that set one (see targetedTotals) —
  // the caption spells out that subset, since the big number above counts
  // every brand and "24% of ฿10M" under "฿9.37M" reads as a wrong sum.
  const online = targetedTotals(brands, (b) => b.revOnlineActual, (b) => b.revOnlineTarget)
  const budget = targetedTotals(brands, (b) => b.budgetUsedAmount, (b) => b.budgetPlanned)
  const kol = targetedTotals(brands, (b) => b.kolActual, (b) => b.kolTarget)
  const pct = (t: { actual: number; target: number }) => (t.target ? (t.actual / t.target) * 100 : undefined)
  // "(3 of 12 brands)" only when some brands have no target — otherwise
  // the figures already match the big number.
  const subset = (t: { count: number }) => (t.count < brands.length ? ` (${t.count} of ${brands.length} brands)` : "")

  const revenueDiff = compareTotal ? diffPct(total.revOnlineActual, compareTotal.revOnlineActual) : null
  const roasDiff = compareTotal ? diffPct(total.adsRoas, compareTotal.adsRoas) : null
  const budgetDiff = compareTotal ? diffPct(total.budgetUsedAmount, compareTotal.budgetUsedAmount) : null
  const kolDiff = compareTotal ? diffPct(total.kolActual, compareTotal.kolActual) : null

  return [
    {
      label: "Revenue (Online)",
      value: formatBahtCompact(total.revOnlineActual),
      countUp: { to: total.revOnlineActual, format: formatBahtCompact },
      caption: online.target
        ? `${formatBahtCompact(online.actual)} / ${formatBahtCompact(online.target)} target${subset(online)}`
        : "no target set",
      icon: Wallet,
      accent: "blue",
      progress: pct(online),
      trend: revenueDiff !== null ? (revenueDiff >= 0 ? "up" : "down") : undefined,
      diffPct: revenueDiff,
      spark: trends ? { values: trends.revenue, format: formatBahtCompact } : undefined,
    },
    {
      label: "Overall ROAS",
      value: formatRoas(total.adsRoas),
      countUp: total.adsRoas !== null ? { to: total.adsRoas, format: (n) => formatRoas(n) } : undefined,
      caption:
        roasReference !== null
          ? `vs ${formatRoas(roasReference)} ${compareTotal ? "compare period" : "previous period"}`
          : "no earlier period to compare",
      icon: TrendingUp,
      accent: "emerald",
      trend: roasDiff !== null ? (roasDiff >= 0 ? "up" : "down") : undefined,
      diffPct: roasDiff,
      // Daily ROAS against a dashed line at the earlier period's — the
      // redesign of the old compare bar.
      spark: trends ? { values: trends.roas, format: (n) => formatRoas(n), reference: roasReference } : undefined,
    },
    {
      label: "Budget Used",
      value: formatBahtCompact(total.budgetUsedAmount),
      countUp: { to: total.budgetUsedAmount, format: formatBahtCompact },
      caption: budget.target
        ? `${formatBahtCompact(budget.actual)} / ${formatBahtCompact(budget.target)} MKT budget${subset(budget)}`
        : "no budget planned",
      icon: CreditCard,
      accent: "amber",
      progress: pct(budget),
      trend: budgetDiff !== null ? (budgetDiff >= 0 ? "up" : "down") : undefined,
      diffPct: budgetDiff,
      spark: trends ? { values: trends.budgetCumulative, format: formatBahtCompact } : undefined,
    },
    {
      label: "Active KOLs",
      value: `${total.kolActual} / ${total.kolTarget ?? "—"}`,
      countUp: { to: total.kolActual, format: (n) => `${Math.round(n)} / ${total.kolTarget ?? "—"}` },
      caption: kol.target ? `${kol.actual} / ${kol.target} target${subset(kol)}` : "no target set",
      icon: Users,
      accent: "violet",
      progress: pct(kol),
      trend: kolDiff !== null ? (kolDiff >= 0 ? "up" : "down") : undefined,
      diffPct: kolDiff,
    },
  ]
}

const COUNT_UP_MS = 1400
// A compare-period swing this big gets a reaction from the figure.
const MOOD_THRESHOLD_PCT = 10

function CountUpValue({ to, format }: { to: number; format: (n: number) => string }) {
  return <>{format(useCountUp(to))}</>
}

// The headline figure: springs when it's well up on the compare period,
// counts down slowly and sags when it's well down.
function MoodyCountUp({
  to,
  format,
  mood,
}: {
  to: number
  format: (n: number) => string
  mood: "happy" | "sad" | null
}) {
  const durationMs = mood === "sad" ? COUNT_UP_MS * 1.6 : COUNT_UP_MS
  const value = useCountUp(to, durationMs)
  const landed = value === to
  const moodClass =
    landed && mood === "happy" ? "animate-boing" : landed && mood === "sad" ? "animate-droop" : ""
  return (
    <span
      className={`inline-block origin-bottom-left motion-reduce:animate-none ${moodClass}`}
      title={
        mood === "happy"
          ? tf({ th: "ปังมาก 🚀", en: "Way up! 🚀" })
          : mood === "sad"
            ? tf({ th: "เดี๋ยวก็ดีขึ้น 🥲", en: "It'll bounce back 🥲" })
            : undefined
      }
    >
      {format(value)}
    </span>
  )
}

// Confetti from a card whose target is hit — once a day per card, after
// the count-up lands. 150%+ gets fireworks on top.
function useTargetCelebration(ref: React.RefObject<HTMLDivElement | null>, label: string, progress?: number) {
  React.useEffect(() => {
    if (progress === undefined || progress < 100) return
    const timer = window.setTimeout(() => {
      if (ref.current && onceToday(`confetti:${label}`)) {
        burstConfetti(ref.current, { fireworks: progress >= 150 })
      }
    }, COUNT_UP_MS)
    return () => window.clearTimeout(timer)
  }, [ref, label, progress])
}

function KpiCardShell({ card, children }: { card: KpiCard; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  useTargetCelebration(ref, card.label, card.progress)
  return (
    <div
      ref={ref}
      className="relative flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-5 text-card-foreground shadow-xs"
    >
      {children}
    </div>
  )
}

// Bar fill that grows in step with the card's counting number.
function CountUpBar({ pct, className }: { pct: number; className: string }) {
  const width = useCountUp(Math.min(100, Math.max(0, pct)))
  return <div className={`h-full rounded-full ${className}`} style={{ width: `${width}%` }} />
}

export function KpiSummaryRow({
  total,
  brands,
  compareTotal,
  trends,
  roasReference,
  isLoading,
}: {
  total: DashboardBrandRow | null
  /** Per-brand rows — the % of target on each card counts only brands that set one. */
  brands: DashboardBrandRow[]
  compareTotal: DashboardBrandRow | null
  /** Sparkline data; cards show no line until it arrives. */
  trends: KpiTrends | null
  /** Dashed line on the ROAS sparkline — the compare period's ROAS, or the previous period's when no compare is set. */
  roasReference: number | null
  isLoading: boolean
}) {
  const playful = usePlayful()

  if (isLoading || !total) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          // Same layout as a real card: icon tile, label + value, caption + trend pill.
          <div key={i} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="h-5 w-20" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-10 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const cards = buildCards(total, brands, compareTotal, trends, roasReference)
  const anyBar = cards.some((c) => c.progress !== undefined)

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const accent = ACCENT_CLASSES[card.accent]
        const Icon = card.icon
        const TrendIcon = card.trend === "down" ? TrendingDown : TrendingUp

        return (
          <KpiCardShell key={card.label} card={card}>
            <div className="flex items-center gap-3">
              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${accent.badge}`}
              >
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold tracking-[0.5px] text-muted-foreground uppercase">
                  {card.label}
                </p>
                <p className="text-[22px] font-bold tracking-tight text-foreground tabular-nums">
                  {card.countUp ? (
                    <MoodyCountUp
                      {...card.countUp}
                      mood={
                        !playful || card.diffPct == null
                          ? null
                          : card.diffPct >= MOOD_THRESHOLD_PCT
                            ? "happy"
                            : card.diffPct <= -MOOD_THRESHOLD_PCT
                              ? "sad"
                              : null
                      }
                    />
                  ) : (
                    card.value
                  )}
                </p>
              </div>
            </div>

            {card.spark && trends ? (
              <Sparkline
                // New range → redraw.
                key={trends.labels.join()}
                values={card.spark.values}
                labels={trends.labels}
                format={card.spark.format}
                reference={card.spark.reference}
                className={accent.line}
              />
            ) : (
              // Cards without a line (Active KOLs, or a 1-day range) keep the same rows as the others.
              trends && <div className="h-10" aria-hidden="true" />
            )}

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {card.progress !== undefined ? (
                  <>
                    {card.caption} · <CountUpValue to={card.progress} format={(n) => `${Math.round(n)}%`} />
                  </>
                ) : (
                  card.caption
                )}
              </p>
              {card.trend && (
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    card.trend === "up"
                      ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                      : "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400"
                  }`}
                >
                  <TrendIcon className="size-3" />
                  {card.diffPct !== undefined && formatDiffPct(card.diffPct)}
                </span>
              )}
            </div>

            {card.progress !== undefined ? (
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                title={`${card.caption} · ${Math.round(card.progress)}%`}
              >
                <CountUpBar pct={card.progress} className={accent.bar} />
              </div>
            ) : (
              // Lines up with the cards that do have a bar — skipped when none
              // do, or it's just empty space at the bottom of every card.
              anyBar && <div className="h-1.5 w-full" aria-hidden="true" />
            )}
          </KpiCardShell>
        )
      })}
    </div>
  )
}
