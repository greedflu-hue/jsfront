import { RotateCcw } from "lucide-react"

/**
 * Icon-only "Clear Filters" for a page's filter controls. Always rendered —
 * greyed out and disabled while nothing is filtered — so it never pops in
 * and shoves the toggles, Filters and date controls around it.
 */
export function ClearFilterButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!active}
      title="Clear Filters"
      aria-label="Clear Filters"
      className="group/icon flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-foreground/30 hover:text-foreground active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:border-border disabled:hover:text-muted-foreground disabled:active:scale-100"
    >
      <RotateCcw className="size-3.5 transition-transform duration-300 group-enabled/icon:group-hover/icon:-rotate-180" />
    </button>
  )
}
