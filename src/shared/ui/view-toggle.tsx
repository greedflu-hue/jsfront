"use client"

import * as React from "react"
import { SlidingIndicator, useSlidingIndicator } from "./sliding-indicator"

interface ViewToggleOption<T extends string> {
  value: T
  label: string
}

interface ViewToggleProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: ViewToggleOption<T>[]
  /** Extra classes on the outer pill (e.g. margin). */
  className?: string
}

/** Segmented pill switch (e.g. Table / Dashboard) — a raised card background slides to the active segment. */
export function ViewToggle<T extends string>({ value, onChange, options, className = "" }: ViewToggleProps<T>) {
  const ref = React.useRef<HTMLDivElement>(null)
  const indicator = useSlidingIndicator(ref, '[data-active="true"]', [value])

  return (
    <div ref={ref} className={`relative inline-flex h-9 items-center gap-0.5 rounded-full border border-border bg-muted/40 p-1 ${className}`}>
      <SlidingIndicator box={indicator} className="rounded-full bg-card shadow-xs" />
      {options.map((opt) => {
        const isActive = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            data-active={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 flex h-7 cursor-pointer items-center rounded-full px-3.5 text-xs font-bold transition-colors active:scale-[0.98] ${
              isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
