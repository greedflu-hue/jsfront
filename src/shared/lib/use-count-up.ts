import * as React from "react"

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// Animates a number toward `target` (ease-out), starting from 0 on first
// mount and from the previous value afterwards — so a new date range
// rolls the figure from its old value instead of resetting to 0. Users
// with reduced motion get the final value straight away.
export function useCountUp(target: number, durationMs = 1400): number {
  const [value, setValue] = React.useState(() => (prefersReducedMotion() ? target : 0))
  const fromRef = React.useRef(value)

  React.useEffect(() => {
    if (prefersReducedMotion()) {
      fromRef.current = target
      setValue(target)
      return
    }
    const from = fromRef.current
    let start: number | null = null
    let frame = 0
    const step = (now: number) => {
      if (start === null) start = now
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = from + (target - from) * eased
      fromRef.current = next
      setValue(next)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    // Background tabs pause requestAnimationFrame — without this the
    // figure would sit at its start value until the tab is shown again.
    const settle = setTimeout(() => {
      cancelAnimationFrame(frame)
      fromRef.current = target
      setValue(target)
    }, durationMs + 100)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [target, durationMs])

  return value
}
