// The company's working day, in minutes since midnight — the one place to
// change if the hours change. Used by the Topbar greeting and the
// app-wide workday nudges (app/ui/workday-nudges.tsx).
export const WORK_START = 8 * 60 + 30 // 08:30
export const LUNCH_START = 12 * 60 // 12:00
export const LUNCH_END = 13 * 60 // 13:00
export const WORK_END = 17 * 60 + 30 // 17:30

export const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes()
export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6

export type WorkPeriod = "night" | "early" | "morning" | "lunch" | "afternoon" | "after-hours"

/** Where `d` falls in a weekday's schedule (callers check isWeekend first). */
export function workPeriodOf(d: Date): WorkPeriod {
  const m = minutesOfDay(d)
  if (m < 5 * 60) return "night"
  if (m < WORK_START) return "early"
  if (m < LUNCH_START) return "morning"
  if (m < LUNCH_END) return "lunch"
  if (m < WORK_END) return "afternoon"
  return "after-hours"
}
