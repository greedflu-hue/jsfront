import { Skeleton } from "@/shared/ui/skeleton"

/**
 * Shown by the router while a page's code is still downloading (each route
 * is its own chunk). Without it the previous page stays on screen under
 * the new URL, which reads as "the click didn't work". Shaped like a
 * typical page: title, subtitle, a toolbar and a table card.
 */
export function RoutePending() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-3 w-40" />
        </div>
        <div className="flex gap-2.5">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-xl border border-border/80 bg-card p-5 shadow-xs">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex gap-6">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
    </div>
  )
}
