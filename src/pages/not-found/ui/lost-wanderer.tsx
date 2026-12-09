import * as React from "react"
import { prefersReducedMotion } from "@/shared/lib/fun"
import { tf } from "@/shared/lib/playful"

const SPEED_PCT_PER_SEC = 9
const FLEE_RADIUS_PX = 70
const MARGIN_PCT = 6

/**
 * Someone pacing back and forth looking for the missing page. Get the
 * mouse close and they bolt to the other side. Static with reduced motion.
 */
export function LostWanderer() {
  const areaRef = React.useRef<HTMLDivElement>(null)
  const walkerRef = React.useRef<HTMLDivElement>(null)
  const [x, setX] = React.useState(50) // % across the strip
  const [facingRight, setFacingRight] = React.useState(true)
  const [scared, setScared] = React.useState(false)
  const scaredUntil = React.useRef(0)
  const state = React.useRef({ x: 50, dir: 1 })

  React.useEffect(() => {
    if (prefersReducedMotion()) return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      // Freeze mid-flee so the dash's CSS transition can play out.
      if (now >= scaredUntil.current) {
        const s = state.current
        s.x += s.dir * SPEED_PCT_PER_SEC * dt
        if (s.x > 100 - MARGIN_PCT || s.x < MARGIN_PCT) {
          s.dir *= -1
          s.x = Math.min(100 - MARGIN_PCT, Math.max(MARGIN_PCT, s.x))
          setFacingRight(s.dir > 0)
        }
        setX(s.x)
        setScared(false)
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [])

  const handlePointerMove = (e: React.PointerEvent) => {
    if (prefersReducedMotion() || performance.now() < scaredUntil.current) return
    const walker = walkerRef.current?.getBoundingClientRect()
    if (!walker) return
    const dx = e.clientX - (walker.left + walker.width / 2)
    const dy = e.clientY - (walker.top + walker.height / 2)
    if (Math.hypot(dx, dy) > FLEE_RADIUS_PX) return
    // Run to the far side from the pointer and keep walking that way.
    const s = state.current
    const fleeRight = dx < 0
    s.x = fleeRight ? Math.min(100 - MARGIN_PCT, s.x + 45) : Math.max(MARGIN_PCT, s.x - 45)
    s.dir = fleeRight ? 1 : -1
    scaredUntil.current = performance.now() + 700
    setFacingRight(fleeRight)
    setScared(true)
    setX(s.x)
  }

  return (
    <div
      ref={areaRef}
      onPointerMove={handlePointerMove}
      className="relative h-20 w-72 select-none sm:w-96"
      aria-hidden="true"
    >
      <div className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-border" />
      <div
        ref={walkerRef}
        className={`absolute bottom-2 flex -translate-x-1/2 flex-col items-center ${
          scared ? "transition-[left] duration-500 ease-out motion-reduce:transition-none" : ""
        }`}
        style={{ left: `${x}%` }}
      >
        <span className="mb-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-muted-foreground shadow-xs">
          {scared
            ? tf({ th: "อย่ามาใกล้! 😱", en: "Don't come closer! 😱" })
            : tf({ th: "หน้านี้ไม่มีน้า… 🔦", en: "Not here either… 🔦" })}
        </span>
        {/* 🚶 faces left; mirror it when walking right. */}
        <span className="text-3xl leading-none" style={{ transform: facingRight ? "scaleX(-1)" : undefined }}>
          {scared ? "🏃" : "🚶"}
        </span>
      </div>
    </div>
  )
}
