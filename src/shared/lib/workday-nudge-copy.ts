import {
  LUNCH_END,
  LUNCH_START,
  WORK_END,
  WORK_START,
  workPeriodOf,
} from "@/shared/lib/work-hours"

// The copy for the workday nudges (app/ui/workday-nudges.tsx), kept here so
// the Profile page's preview can show the same toasts.

// Fired once on the weekday minute they name (or within the next couple of
// minutes — background tabs only tick about once a minute), if the app is
// open then.
export type Copy = { th: string; en: string }

export const SCHEDULE: { at: number; emoji: string; text: Copy; party?: boolean }[] = [
  { at: WORK_START, emoji: "☕", text: { th: "8:30 แล้ว เริ่มงาน! วันนี้ปังแน่นอน", en: "8:30 — let's make today a great one!" } },
  { at: 9 * 60, emoji: "🧋", text: { th: "อ่อมมั้ย สั่งชาตรามือมั้ย", en: "Feeling peckish? Thai milk tea time" } },
  { at: 10 * 60, emoji: "🍪", text: { th: "สิบโมงแล้ว หาขนมรองท้องหน่อยมั้ย", en: "10 o'clock — a little snack, maybe?" } },
  { at: LUNCH_START - 10, emoji: "⏳", text: { th: "อีก 10 นาทีพักเที่ยง อดทนอีกนิด", en: "Lunch in 10 minutes — almost there!" } },
  { at: LUNCH_START, emoji: "🍚", text: { th: "เที่ยงแล้ว! ไปกินข้าวๆ", en: "Lunchtime! Enjoy your meal" } },
  { at: LUNCH_END - 5, emoji: "🥲", text: { th: "อีก 5 นาทีหมดเวลาพักแล้วนะ…", en: "5 minutes of lunch left…" } },
  { at: LUNCH_END, emoji: "💪", text: { th: "บ่ายโมงแล้ว กลับมาลุยต่อ!", en: "1 pm — back to it!" } },
  { at: 15 * 60, emoji: "😪", text: { th: "บ่ายสามแล้ว ง่วงมั้ย ไปชงกาแฟก่อน", en: "3 pm slump? Coffee time" } },
  { at: WORK_END - 10, emoji: "🎒", text: { th: "อีก 10 นาทีเลิกงาน เก็บของได้แล้ว", en: "10 minutes to go — time to wrap up" } },
  { at: WORK_END, emoji: "🏃", text: { th: "5 โมงครึ่งแล้ว เลิกงาน! กลับบ้านได้ 🎉", en: "5:30 — that's a wrap! Have a good evening 🎉" }, party: true },
  { at: 19 * 60, emoji: "🌙", text: { th: "หนึ่งทุ่มแล้ว OT เหรอ… สู้ ๆ นะ", en: "Working late? Don't forget to rest" } },
]

export const isDue = (at: number, minute: number) => minute >= at && minute < at + 3

// Said once a day when you open the app in that part of the day.
export const ON_OPEN: Partial<Record<ReturnType<typeof workPeriodOf>, { emoji: string; text: Copy }>> = {
  early: { emoji: "☀️", text: { th: "มาก่อนเวลางานอีกแล้ว ขยันจัง", en: "You're in early — nice!" } },
  lunch: { emoji: "😅", text: { th: "พักเที่ยงอยู่นะ ยังจะมาดูยอดอีก", en: "It's lunch break — the numbers can wait" } },
  "after-hours": { emoji: "👀", text: { th: "เลิกงานแล้วยังไม่กลับบ้านอีก", en: "Still here after hours? Don't stay too late" } },
}

/**
 * What a weekday at `minute` (minutes since midnight) would say: the
 * scheduled toast due then, else the on-open quip for that part of the day.
 */
export function nudgeAt(minute: number): { emoji: string; text: Copy; party?: boolean } | undefined {
  const scheduled = SCHEDULE.find((item) => isDue(item.at, minute))
  if (scheduled) return scheduled
  const d = new Date()
  d.setHours(Math.floor(minute / 60), minute % 60, 0, 0)
  return ON_OPEN[workPeriodOf(d)]
}
