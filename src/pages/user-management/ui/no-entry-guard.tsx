import * as React from "react"
import { shakeElement } from "@/shared/lib/fun"
import { tf } from "@/shared/lib/playful"
import { toast } from "@/shared/ui/toaster"

const GUARD_LINES = {
  th: [
    "ชื่อไม่อยู่ในลิสต์ครับ 🙅",
    "ขอดูบัตร admin หน่อยครับ 🪪",
    "วันนี้ปิดรับแขกครับ 🚫",
    "ยืนตรงนี้มาทั้งวันแล้ว ไม่ให้ผ่านครับ 😤",
    "ลองไปขอ admin ดูครับ ผมช่วยไม่ได้ 🤷",
  ],
  en: [
    "Sorry, you're not on the list 🙅",
    "Admin pass, please 🪪",
    "No visitors today, I'm afraid 🚫",
    "Been guarding this door all day — no entry 😤",
    "Try asking an admin — I can't help 🤷",
  ],
}

// Clicks this many times and the guard threatens to tell an admin.
const PESTER_LIMIT = 5

/**
 * The non-admin User Management view's illustration: a guard behind a
 * velvet rope. Click him and he shakes his head and says something else;
 * keep at it and he calls the admin on you.
 */
export function NoEntryGuard() {
  const guardRef = React.useRef<HTMLButtonElement>(null)
  const lines = tf(GUARD_LINES)
  const [line, setLine] = React.useState(0)
  const clicks = React.useRef(0)

  const handleClick = () => {
    shakeElement(guardRef.current)
    setLine((i) => (i + 1) % lines.length)
    clicks.current += 1
    if (clicks.current === PESTER_LIMIT) {
      clicks.current = 0
      toast.fun(tf({ th: "แอบมาอีกแล้วนะ… เดี๋ยวฟ้อง admin", en: "You again? I'm calling the admin…" }), "📞")
    }
  }

  return (
    <div className="flex flex-col items-center select-none" aria-hidden="true">
      {/* Speech bubble — re-keyed so each new line pops in */}
      <span
        key={line}
        className="relative mb-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold whitespace-nowrap text-foreground shadow-xs animate-in fade-in zoom-in-95 duration-200 motion-reduce:animate-none"
      >
        {lines[line]}
        <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-r border-b border-border bg-card" />
      </span>

      <div className="relative flex items-end gap-1">
        <span className="text-4xl leading-none">🚪</span>
        <button
          ref={guardRef}
          type="button"
          tabIndex={-1}
          onClick={handleClick}
          title={tf({ th: "ลองขอดี ๆ", en: "Ask nicely" })}
          className="cursor-pointer text-5xl leading-none transition-transform hover:-translate-y-0.5 active:scale-95 motion-reduce:transition-none"
        >
          💂
        </button>
      </div>

      {/* Velvet rope: two brass posts with a sagging red rope between them */}
      <svg viewBox="0 0 160 36" className="-mt-5 w-40" fill="none">
        <path d="M14 10 Q80 34 146 10" stroke="#b91c1c" strokeWidth="4" strokeLinecap="round" />
        {[14, 146].map((x) => (
          <g key={x}>
            <rect x={x - 2.5} y="6" width="5" height="28" rx="2" fill="#ca8a04" />
            <circle cx={x} cy="6" r="4.5" fill="#eab308" />
          </g>
        ))}
      </svg>
    </div>
  )
}
