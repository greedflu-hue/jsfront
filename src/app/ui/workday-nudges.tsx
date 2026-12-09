import * as React from "react"
import { burstConfetti, onceToday } from "@/shared/lib/fun"
import { useNow } from "@/shared/lib/on-air"
import { isWeekend, minutesOfDay, workPeriodOf } from "@/shared/lib/work-hours"
import { ON_OPEN, SCHEDULE, isDue } from "@/shared/lib/workday-nudge-copy"
import { tf } from "@/shared/lib/playful"
import { toast } from "@/shared/ui/toaster"

const BREAK_EVERY_MS = 2 * 60 * 60 * 1000

/**
 * Light-hearted reminders built around the office day (08:30–17:30, lunch
 * 12:00–13:00 — see shared/lib/work-hours.ts): toasts at set times, a
 * one-off quip when you open the app early / at lunch / after hours, and a
 * stretch reminder after two hours with the tab open. Weekdays only, each
 * at most once a day. Mounted once in the app shell.
 */
export function WorkdayNudges() {
  const now = useNow(30_000)
  // When the current 2-hour stretch started; set on mount (refs can't
  // call Date.now() during render).
  const visibleSince = React.useRef(0)
  React.useEffect(() => {
    visibleSince.current = Date.now()
  }, [])

  // On open
  React.useEffect(() => {
    const d = new Date()
    if (isWeekend(d)) return
    const quip = ON_OPEN[workPeriodOf(d)]
    // A scheduled moment due right now says it better (e.g. opening at 17:30
    // gets "home time!", not "still here after hours?").
    const scheduledNow = SCHEDULE.some((item) => isDue(item.at, minutesOfDay(d)))
    if (quip && !scheduledNow && onceToday(`open:${workPeriodOf(d)}`)) {
      // Let the page settle first so the toast doesn't land on a skeleton.
      const t = window.setTimeout(() => toast.fun(tf(quip.text), quip.emoji), 1500)
      return () => window.clearTimeout(t)
    }
  }, [])

  // Scheduled moments + the 2-hour stretch reminder, checked on every tick
  React.useEffect(() => {
    if (isWeekend(now)) return
    const m = minutesOfDay(now)
    for (const item of SCHEDULE) {
      if (isDue(item.at, m) && onceToday(`at:${item.at}`)) {
        toast.fun(tf(item.text), item.emoji)
        if (item.party) burstConfetti(document.body, { fireworks: true })
      }
    }

    const period = workPeriodOf(now)
    const working = period === "morning" || period === "afternoon"
    if (working && document.visibilityState === "visible" && Date.now() - visibleSince.current >= BREAK_EVERY_MS) {
      visibleSince.current = Date.now()
      toast.fun(
        tf({ th: "ทำงานมา 2 ชม. แล้ว ลุกไปยืดเส้น ดื่มน้ำหน่อย", en: "Two hours in — time to stretch and grab some water" }),
        "🧘"
      )
    }
  }, [now])

  // Time away from the tab counts as a break — restart the 2-hour count.
  React.useEffect(() => {
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > 10 * 60 * 1000) visibleSince.current = Date.now()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])

  return null
}
