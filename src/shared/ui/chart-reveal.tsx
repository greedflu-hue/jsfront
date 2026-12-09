import * as React from "react"
import { useCountUp } from "@/shared/lib/use-count-up"

// Wraps an SVG chart's data layer (lines, areas, points, x-axis labels)
// so it draws in from left to right when it first appears. The y grid
// and its labels stay outside it and show straight away. Give it a new `key` from the
// parent to replay the sweep (e.g. when the metric or brand changes).
// Once the sweep finishes the clip is dropped, so tooltips that poke
// outside the plot area aren't cut off.
export function ChartReveal({
  width,
  height,
  durationMs = 1500,
  children,
}: {
  width: number
  height: number
  durationMs?: number
  children: React.ReactNode
}) {
  const clipId = `chart-reveal-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const progress = useCountUp(1, durationMs)

  if (progress >= 1) return <g>{children}</g>

  // Padded so points and strokes on the plot's edges aren't shaved off
  // mid-sweep.
  const pad = 40
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <rect x={-pad} y={-pad} width={(width + pad * 2) * progress} height={height + pad * 2} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </>
  )
}
