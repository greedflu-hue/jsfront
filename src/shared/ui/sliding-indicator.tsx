import * as React from "react"

type Box = { top: number; left: number; width: number; height: number; animate: boolean }

/**
 * Tracks the box of the active item inside `containerRef` (found with
 * `selector`, e.g. `[data-active="true"]`) so one highlight can slide
 * between items instead of each item painting its own. Re-measures when
 * any of `deps` change and when the container resizes. The first placement
 * doesn't animate — it should just be there on load.
 */
export function useSlidingIndicator(
  containerRef: React.RefObject<HTMLElement | null>,
  selector: string,
  deps: React.DependencyList
): Box | null {
  const [box, setBox] = React.useState<Box | null>(null)
  const placedRef = React.useRef(false)

  React.useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    const measure = () => {
      const active = container.querySelector<HTMLElement>(selector)
      if (!active) {
        setBox(null)
        return
      }
      const c = container.getBoundingClientRect()
      const r = active.getBoundingClientRect()
      setBox({
        top: r.top - c.top - container.clientTop,
        left: r.left - c.left - container.clientLeft,
        width: r.width,
        height: r.height,
        animate: placedRef.current,
      })
      placedRef.current = true
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, selector, ...deps])

  return box
}

/** The highlight itself — put it first inside a `relative` container, items above it (`relative z-10`). */
export function SlidingIndicator({ box, className }: { box: Box | null; className: string }) {
  if (!box) return null
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${className} ${
        box.animate ? "transition-all duration-300 ease-out motion-reduce:transition-none" : ""
      }`}
      style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
    />
  )
}
