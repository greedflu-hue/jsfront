import type { LucideIcon } from "lucide-react"
import * as React from "react"
import { Inbox, RotateCcw, SearchX } from "lucide-react"
import { EMPTY_QUIPS, pickRandom } from "@/shared/lib/fun"
import { tf, usePlayful } from "@/shared/lib/playful"

/**
 * A table's "nothing here" row: icon tile, title, optional hint, and a
 * Clear filters button when the emptiness comes from filters. The content
 * is pinned to the visible width of the scroll container (see
 * `.table-empty` in index.css), so on a narrow screen it stays in view
 * instead of centring on a table wider than the phone.
 */
export function TableEmptyRow({
  columns,
  title,
  description,
  icon,
  onClearFilters,
}: {
  columns: number
  title: string
  description?: string
  /** Defaults to SearchX when filtered, Inbox otherwise. */
  icon?: LucideIcon
  /** Pass when filters caused the empty result — shows a Clear filters button. */
  onClearFilters?: () => void
}) {
  const Icon = icon ?? (onClearFilters ? SearchX : Inbox)
  // Picked once per mount so it doesn't change on every re-render.
  const [quip] = React.useState(() => pickRandom(tf(EMPTY_QUIPS)))
  const playful = usePlayful()
  return (
    <tr>
      <td colSpan={columns} className="p-0 font-normal">
        <div className="table-empty flex flex-col items-center px-6 py-10 text-center">
          <div className="relative">
            <div className="flex size-11 animate-float items-center justify-center rounded-xl bg-muted text-muted-foreground motion-reduce:animate-none">
              <Icon className="size-5" />
            </div>
            {/* A sloth sitting on the tile, waiting with you. */}
            {playful && (
              <span
                aria-hidden="true"
                className="absolute -top-3 -right-4 origin-bottom animate-sway text-lg leading-none motion-reduce:animate-none"
              >
                🦥
              </span>
            )}
          </div>
          <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
          {description && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{description}</p>}
          {playful && <p className="mt-2 text-[11px] text-muted-foreground/70 italic">{quip}</p>}
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="group/icon mt-4 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/60 active:scale-[0.98]"
            >
              <RotateCcw className="size-3 transition-transform duration-300 group-hover/icon:-rotate-180" />
              Clear filters
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
