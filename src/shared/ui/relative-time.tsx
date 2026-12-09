import * as React from "react"
import { formatDateTime, formatRelativeTime } from "@/shared/lib/iso-date"
import { useMediaQuery } from "@/shared/lib/use-media-query"

// One shared minute ticker for every <RelativeTime> on screen, rather than
// an interval per table cell — it only runs while at least one is mounted.
const TICK_MS = 60_000
const listeners = new Set<() => void>()
let now = Date.now()
let timer: ReturnType<typeof setInterval> | undefined

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    now = Date.now()
    timer = setInterval(() => {
      now = Date.now()
      listeners.forEach((l) => l())
    }, TICK_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(timer)
      timer = undefined
    }
  }
}

const getNow = () => now

/**
 * "3h ago" that keeps itself current while the page stays open — a plain
 * formatRelativeTime() call would freeze at whatever it said on first
 * render. `title` (e.g. the full "8 Oct 2026, 14:30") shows on hover.
 *
 * Touch screens can't hover, so the title would be unreachable there —
 * they get the full date and time as the text instead.
 */
export function RelativeTime({ value, title, className }: { value: string; title?: string; className?: string }) {
  const nowMs = React.useSyncExternalStore(subscribe, getNow)
  const canHover = !useMediaQuery("(hover: none)")
  return (
    <span title={canHover ? title : undefined} className={className}>
      {canHover ? formatRelativeTime(value, new Date(nowMs)) : formatDateTime(value)}
    </span>
  )
}
