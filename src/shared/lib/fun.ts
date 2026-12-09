import { isPlayful } from "./playful"

// Helpers for the playful extras (confetti, quips, easter eggs). Every
// effect here checks prefersReducedMotion() itself, so callers can fire
// them without guarding.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

/**
 * True the first time it's called for `key` on a given day, false after —
 * so a celebration doesn't replay on every visit. Falls back to "yes" when
 * storage is unavailable (private window), which only means an extra party.
 */
export function onceToday(key: string): boolean {
  const today = new Date().toISOString().slice(0, 10)
  const storageKey = `fun:${key}`
  try {
    if (localStorage.getItem(storageKey) === today) return false
    localStorage.setItem(storageKey, today)
  } catch {
    // ignore — storage blocked
  }
  return true
}

/** Side-to-side "no" shake, e.g. a sign-in card after a failed attempt. */
export function shakeElement(el: Element | null | undefined) {
  if (!el || prefersReducedMotion()) return
  el.animate(
    [
      { transform: "translateX(0) rotate(0)" },
      { transform: "translateX(-10px) rotate(-1.5deg)" },
      { transform: "translateX(9px) rotate(1.2deg)" },
      { transform: "translateX(-7px) rotate(-0.8deg)" },
      { transform: "translateX(5px) rotate(0.5deg)" },
      { transform: "translateX(-2px) rotate(0)" },
      { transform: "translateX(0) rotate(0)" },
    ],
    { duration: 550, easing: "ease-in-out" }
  )
}

const CONFETTI_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#ef4444", "#06b6d4"]

/**
 * Fires a burst of confetti from the centre of `el`. Plain DOM + Web
 * Animations so it needs no React state and cleans itself up.
 * `fireworks` adds a few extra bursts up in the air for a bigger party.
 */
export function burstConfetti(el: Element, { fireworks = false }: { fireworks?: boolean } = {}) {
  if (prefersReducedMotion() || !isPlayful()) return
  const rect = el.getBoundingClientRect()
  burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, 40)
  if (fireworks) {
    ;[0, 1, 2].forEach((i) =>
      window.setTimeout(
        () =>
          burstAt(
            rect.left + rect.width * (0.2 + Math.random() * 0.6),
            Math.max(40, rect.top - 60 - Math.random() * 80),
            28,
            true
          ),
        350 + i * 300
      )
    )
  }
}

function burstAt(x: number, y: number, count: number, round = false) {
  const layer = document.createElement("div")
  layer.setAttribute("aria-hidden", "true")
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden"
  document.body.appendChild(layer)

  const animations = Array.from({ length: count }, () => {
    const piece = document.createElement("span")
    const size = 5 + Math.random() * 5
    piece.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${
      round ? size : size * 0.45
    }px;background:${pickRandom(CONFETTI_COLORS)};border-radius:${round ? "9999px" : "1px"}`
    layer.appendChild(piece)

    const angle = Math.random() * Math.PI * 2
    const speed = 70 + Math.random() * 150
    const dx = Math.cos(angle) * speed
    const dy = Math.sin(angle) * speed - 90
    return piece.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx * 1.3}px, ${dy + 220}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 700, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }
    ).finished
  })
  Promise.allSettled(animations).then(() => layer.remove())
}

/** Shown in TableEmptyRow under the real empty-state text (pick with tf()). */
export const EMPTY_QUIPS = {
  th: [
    "ยังไม่มีไลฟ์ แอดมินกินข้าวอยู่ 🍜",
    "ว่างเหมือนกระเป๋าตังค์สิ้นเดือน 💸",
    "data ยังไม่ตื่น ปลุกแล้วไม่ยอมลุก 😴",
    "ที่นี่เงียบ… เงียบเกินไป 🦗",
    "ไม่มีอะไรให้ดู แต่ตารางสวยนะ ✨",
  ],
  en: [
    "Nothing here yet — everyone's at lunch 🍜",
    "Emptier than a wallet at month-end 💸",
    "The data hasn't woken up yet 😴",
    "Quiet… too quiet 🦗",
    "Nothing to see — but nice table, right? ✨",
  ],
}

/** Rotated under skeletons that take longer than ~2 s (pick with tf()). */
export const LOADING_QUIPS = {
  th: [
    "กำลังนับเงิน… 💰",
    "กำลังปลุก backend… ⏰",
    // "รอ Shopee ตอบแชท… 🛒",
    "ขอเวลาชงกาแฟสักครู่ ☕",
    "กำลังถาม Excel ว่าโอเคไหม… 📊",
  ],
  en: [
    "Counting the money… 💰",
    "Waking up the backend… ⏰",
    "Brewing a coffee, one sec ☕",
    "Asking Excel nicely… 📊",
  ],
}
