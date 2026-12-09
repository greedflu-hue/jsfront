import * as React from "react"
import { shakeElement } from "@/shared/lib/fun"
import { useCountUp } from "@/shared/lib/use-count-up"
import { tf } from "@/shared/lib/playful"
import { toast } from "./toaster"

const EXCUSES = {
  th: [
    "ใจเย็น ๆ ครับ กำลังรอปูนแห้ง 🧱",
    "ช่างไปกินข้าวแป๊บครับ 🍜",
    "ฝนตก ขอเลื่อนอีกนิดครับ 🌧️",
    "อีก 5 นาทีครับ (5 นาทีของช่างนะ) ⏳",
    "เหลือแค่ทาสีครับ… ทั้งตึก 🎨",
  ],
  en: [
    "Hang on — the concrete's still drying 🧱",
    "The crew's out for lunch 🍜",
    "Rain delay, sorry 🌧️",
    "Five more minutes (builder's minutes) ⏳",
    "Just the painting left… the whole building 🎨",
  ],
}

// Clicks this many times and the worker asks for more budget.
const HURRY_LIMIT = 5
// The bar always gets "almost there" and then just… stays.
const STUCK_AT = 99

/**
 * The Coming soon page's illustration: a worker hammering away behind a
 * barrier, a progress bar that climbs to 99% and stalls there forever,
 * and a fresh excuse every time you click the worker.
 */
export function ConstructionScene() {
  const workerRef = React.useRef<HTMLButtonElement>(null)
  const excuses = tf(EXCUSES)
  const [excuse, setExcuse] = React.useState<number | null>(null)
  const clicks = React.useRef(0)
  const progress = useCountUp(STUCK_AT, 2600)

  const handleClick = () => {
    shakeElement(workerRef.current)
    setExcuse((i) => (i === null ? 0 : (i + 1) % excuses.length))
    clicks.current += 1
    if (clicks.current === HURRY_LIMIT) {
      clicks.current = 0
      // English viewers don't get the budget joke.
      toast.fun(tf({ th: "เร่งได้ครับ แต่ต้องเพิ่มงบนะ", en: "Rushing the builders won't help 😅" }), tf({ th: "💸", en: "🦺" }))
    }
  }

  return (
    <div className="flex w-64 flex-col items-center select-none" aria-hidden="true">
      <span
        key={excuse ?? "idle"}
        className="mb-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold whitespace-nowrap text-foreground shadow-xs animate-in fade-in zoom-in-95 duration-200 motion-reduce:animate-none"
      >
        {excuse === null ? tf({ th: "กำลังสร้างอยู่ครับ อย่าเพิ่งเข้ามา 👷", en: "Under construction — hard hats only 👷" }) : excuses[excuse]}
      </span>

      <div className="flex items-end gap-1">
        <span className="text-3xl leading-none">🚧</span>
        <button
          ref={workerRef}
          type="button"
          tabIndex={-1}
          onClick={handleClick}
          title={tf({ th: "เร่งช่าง", en: "Hurry the builder" })}
          className="relative mr-5 cursor-pointer text-5xl leading-none transition-transform hover:-translate-y-0.5 active:scale-95 motion-reduce:transition-none"
        >
          👷
          {/* Hammer swinging from the worker's hand */}
          <span className="absolute -right-4 bottom-2 origin-bottom-left animate-hammer text-2xl motion-reduce:animate-none">
            🔨
          </span>
        </button>
        <span className="text-3xl leading-none">🚧</span>
      </div>

      <div className="mt-4 w-full">
        <div className="flex justify-between text-[11px] font-semibold text-muted-foreground">
          <span>{tf({ th: "ความคืบหน้า", en: "Progress" })}</span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-[repeating-linear-gradient(-45deg,#f59e0b_0_8px,#1f2937_8px_16px)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  )
}
