import * as React from "react"
import { ChartReveal } from "./chart-reveal"

const W = 100
const H = 32
// Room above/below the line so the stroke and hover dot aren't clipped.
const PAD_Y = 3

/**
 * A small trend line with a soft area fill, for KPI cards. Colour comes
 * from `currentColor`, so set it with a `text-*` class. `null` values
 * (e.g. ROAS on a day with no ad spend) leave a gap. Hovering shows the
 * nearest day's value. Sweeps in left to right on mount (ChartReveal,
 * same as the app's other charts) — give it a new `key` to replay.
 */
export function Sparkline({
  values,
  labels,
  format,
  reference,
  referenceLabel,
  className = "",
}: {
  values: (number | null)[]
  /** One per value, shown on hover (e.g. "12 Oct"). */
  labels: string[]
  format: (n: number) => string
  /** Dashed horizontal line, e.g. the compare period's average. */
  reference?: number | null
  referenceLabel?: string
  className?: string
}) {
  const gradientId = React.useId()
  const [hover, setHover] = React.useState<number | null>(null)

  const present = values.filter((v): v is number => v !== null)
  // Too few points for a line: keep the space so neighbouring cards still line up.
  if (values.length < 2 || present.length < 2) return <div className={`h-10 w-full ${className}`} aria-hidden="true" />

  const pool = reference != null ? [...present, reference] : present
  const min = Math.min(0, ...pool)
  const max = Math.max(...pool)
  const span = max - min || 1
  const x = (i: number) => (i / (values.length - 1)) * W
  const y = (v: number) => PAD_Y + (1 - (v - min) / span) * (H - PAD_Y * 2)

  // Split at nulls so a missing day is a gap, not a dive to zero.
  const segments: { i: number; v: number }[][] = []
  values.forEach((v, i) => {
    if (v === null) return
    const prev = values[i - 1]
    if (i === 0 || prev === null || prev === undefined) segments.push([])
    segments[segments.length - 1].push({ i, v })
  })
  const line = segments
    .map((seg) => seg.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i).toFixed(2)},${y(p.v).toFixed(2)}`).join(""))
    .join("")
  const area = segments
    .filter((seg) => seg.length > 1)
    .map(
      (seg) =>
        `M${x(seg[0].i).toFixed(2)},${H}` +
        seg.map((p) => `L${x(p.i).toFixed(2)},${y(p.v).toFixed(2)}`).join("") +
        `L${x(seg[seg.length - 1].i).toFixed(2)},${H}Z`,
    )
    .join("")

  const hovered = hover !== null ? values[hover] : null

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - rect.left) / rect.width) * (values.length - 1))
    setHover(Math.max(0, Math.min(values.length - 1, i)))
  }

  return (
    <div
      className={`relative h-10 w-full ${className}`}
      onPointerMove={onMove}
      onPointerLeave={() => setHover(null)}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Same length as the KPI value's count-up. */}
        <ChartReveal width={W} height={H} durationMs={1400}>
        <path d={area} fill={`url(#${gradientId})`} />
        {reference != null && (
          <line
            x1={0}
            x2={W}
            y1={y(reference)}
            y2={y(reference)}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeWidth={1}
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        </ChartReveal>
        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={0}
            y2={H}
            stroke="currentColor"
            strokeOpacity={0.25}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* HTML, not SVG: the SVG is stretched, which would squash a circle. */}
      {hover !== null && hovered !== null && (
        <span
          className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-current shadow-xs"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(hovered) / H) * 100}%` }}
        />
      )}
      {hover !== null && (
        <span
          className={`pointer-events-none absolute -top-7 z-10 rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-background shadow-sm animate-in fade-in duration-150 motion-reduce:animate-none ${
            hover > (values.length - 1) / 2 ? "-translate-x-full" : ""
          }`}
          style={{ left: `${(x(hover) / W) * 100}%` }}
        >
          {labels[hover]} · {hovered !== null ? format(hovered) : "—"}
        </span>
      )}
      {referenceLabel && reference != null && <span className="sr-only">{referenceLabel}</span>}
    </div>
  )
}
