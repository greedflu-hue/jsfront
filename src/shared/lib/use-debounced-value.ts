import * as React from "react"

// Delays a changing value so consumers (typically a data-fetching call) only
// react after `delayMs` has passed with no further changes — the UI control
// bound to the source value still updates instantly, only this derived copy
// lags behind.
export function useDebouncedValue<T>(value: T, delayMs = 500): T {
  const [debounced, setDebounced] = React.useState(value)

  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
