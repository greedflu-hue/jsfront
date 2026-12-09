import * as React from "react"

/**
 * Animates its own height to fit whatever is inside, so content that
 * changes size (a card switching from view to edit mode) grows or shrinks
 * smoothly instead of jumping. Measures the content with a ResizeObserver;
 * the first measurement just sets the height without animating.
 */
export function AutoHeight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const innerRef = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState<number | undefined>(undefined)

  React.useLayoutEffect(() => {
    const inner = innerRef.current
    if (!inner) return
    const measure = () => setHeight(inner.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      style={{ height }}
      className={`overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none ${className}`}
    >
      <div ref={innerRef}>{children}</div>
    </div>
  )
}
