import * as React from "react"

// Tracks a CSS media query, e.g. useMediaQuery("(min-width: 768px)").
// Prefer Tailwind breakpoints for styling — use this only when the markup
// itself has to differ (like the sidebar switching to a drawer on mobile).
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query]
  )
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

// Tailwind's `md` breakpoint — below this the sidebar becomes a drawer.
export const DESKTOP_QUERY = "(min-width: 768px)"
