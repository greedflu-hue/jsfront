import * as React from "react"
import { LOADING_QUIPS, pickRandom } from "@/shared/lib/fun"
import { tf, usePlayful } from "@/shared/lib/playful"

const SHOW_AFTER_MS = 2000
const ROTATE_EVERY_MS = 2500

/**
 * A small joke that only appears once a skeleton has been up for 2 s,
 * then changes every few seconds — fast loads never see it.
 */
export function SlowLoadingQuip({ className = "" }: { className?: string }) {
  const [quip, setQuip] = React.useState<string | null>(null)
  const playful = usePlayful()

  React.useEffect(() => {
    let rotate: number | undefined
    const show = window.setTimeout(() => {
      const quips = tf(LOADING_QUIPS)
      setQuip(pickRandom(quips))
      rotate = window.setInterval(
        () => setQuip((prev) => pickRandom(quips.filter((q) => q !== prev))),
        ROTATE_EVERY_MS
      )
    }, SHOW_AFTER_MS)
    return () => {
      window.clearTimeout(show)
      window.clearInterval(rotate)
    }
  }, [])

  if (!quip || !playful) return null
  return (
    <span
      key={quip}
      aria-live="polite"
      className={`text-[11px] font-medium text-muted-foreground animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none ${className}`}
    >
      {quip}
    </span>
  )
}
