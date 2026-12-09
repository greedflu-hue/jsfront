import * as React from "react"

/**
 * Closes a modal on Escape while it's open — every modal uses this so
 * Esc behaves the same as clicking the backdrop or the X.
 */
export function useEscapeKey(isOpen: boolean, onClose: () => void) {
  // Latest onClose without re-binding the listener every render (callers
  // usually pass an inline arrow).
  const onCloseRef = React.useRef(onClose)
  React.useEffect(() => {
    onCloseRef.current = onClose
  })

  React.useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen])
}
