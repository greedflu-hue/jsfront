import * as React from "react"
import { toIsoDate } from "./iso-date"

// "20:00", "20.00" → minutes since midnight; null if it isn't a time.
function toMinutes(hhmm: string | null | undefined): number | null {
  const m = hhmm?.trim().match(/^(\d{1,2})[:.](\d{2})$/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Splits a stored "20:00 – 22:00" / "20.00-22.00" range into its two ends. */
export function splitTimeRange(range: string): [string | null, string | null] {
  const [start, end] = range.split(/\s*[–-]\s*/)
  return [start ?? null, end ?? null]
}

// Whether a live booked on `date` (YYYY-MM-DD) from `start` to `end` is on
// air right now. Live times are wall-clock times (see to-live-session.ts),
// so they're compared against the viewer's local clock as-is. An end at or
// before the start runs past midnight.
export function isOnAir(
  date: string | undefined,
  start: string | null,
  end: string | null,
  now: Date = new Date()
): boolean {
  const s = toMinutes(start)
  const e = toMinutes(end)
  if (!date || s === null || e === null) return false
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const today = toIsoDate(now)
  if (e > s) return date === today && nowMin >= s && nowMin < e
  // Overnight: the evening part on its own date, the early-morning tail the day after.
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  return (date === today && nowMin >= s) || (date === toIsoDate(yesterday) && nowMin < e)
}

// The current time, refreshed every `intervalMs` — so an "on air" marker
// appears and clears on its own while the page stays open.
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
