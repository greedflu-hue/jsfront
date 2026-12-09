import * as React from "react"

/**
 * Fades its content in when it mounts. Give it a different `key` per view
 * (e.g. overview vs a brand's detail) so switching views inside a page
 * fades the same way navigating between pages does.
 */
export function FadeIn({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`animate-in fade-in duration-300 motion-reduce:animate-none ${className}`}>{children}</div>
}
