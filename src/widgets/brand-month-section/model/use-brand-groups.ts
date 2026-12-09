import * as React from "react"

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Which brand groups are open on Official/Affiliate Live — collapsed by
 * default. Collapsing keeps a group's rows mounted for `closeMs` while they
 * animate out (`isClosing`), then drops them; re-opening mid-close cancels
 * the drop.
 */
export function useBrandGroups(closeMs = 200) {
  const [open, setOpen] = React.useState<Set<string>>(new Set())
  const [closing, setClosing] = React.useState<Set<string>>(new Set())
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>())

  React.useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  const without = (set: Set<string>, brand: string) => {
    const next = new Set(set)
    next.delete(brand)
    return next
  }

  const toggle = (brand: string) => {
    const timer = timers.current.get(brand)
    if (closing.has(brand)) {
      // Clicked again while closing — keep it open.
      if (timer) clearTimeout(timer)
      timers.current.delete(brand)
      setClosing((prev) => without(prev, brand))
      return
    }
    if (!open.has(brand)) {
      setOpen((prev) => new Set(prev).add(brand))
      return
    }
    if (prefersReducedMotion()) {
      setOpen((prev) => without(prev, brand))
      return
    }
    setClosing((prev) => new Set(prev).add(brand))
    timers.current.set(
      brand,
      setTimeout(() => {
        timers.current.delete(brand)
        setOpen((prev) => without(prev, brand))
        setClosing((prev) => without(prev, brand))
      }, closeMs)
    )
  }

  return {
    /** Rows should be in the DOM (open, or animating closed). */
    isMounted: (brand: string) => open.has(brand),
    /** Open and staying open — drives the chevron. */
    isExpanded: (brand: string) => open.has(brand) && !closing.has(brand),
    isClosing: (brand: string) => closing.has(brand),
    toggle,
  }
}
