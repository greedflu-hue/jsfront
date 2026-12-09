import * as React from "react"
import { isPlayful, tf } from "@/shared/lib/playful"
import { toast } from "@/shared/ui/toaster"

const SEQUENCE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const DURATION_MS = 10_000

// ↑↑↓↓←→←→BA anywhere in the app: everything goes handwriting (the
// `konami-mode` class in index.css) for 10 seconds, then a reality check.
export function KonamiEasterEgg() {
  React.useEffect(() => {
    let progress = 0
    let timer: number | undefined

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      progress = key === SEQUENCE[progress] ? progress + 1 : key === SEQUENCE[0] ? 1 : 0
      if (progress < SEQUENCE.length) return
      progress = 0
      if (timer !== undefined || !isPlayful()) return
      document.documentElement.classList.add("konami-mode")
      toast.fun(tf({ th: "โหมดโชว์ของ เปิดแล้ว!", en: "Show-off mode: on!" }), "🎮")
      timer = window.setTimeout(() => {
        document.documentElement.classList.remove("konami-mode")
        toast.fun(tf({ th: "ไม่มีอะไรหรอก กลับไปทำงาน", en: "Nothing to see here — back to work" }), "😏")
        timer = undefined
      }, DURATION_MS)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.clearTimeout(timer)
      document.documentElement.classList.remove("konami-mode")
    }
  }, [])

  return null
}
