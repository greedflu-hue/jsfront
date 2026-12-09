import { Skeleton } from "./skeleton"
import { SlowLoadingQuip } from "./slow-loading-quip"

interface ChartSkeletonProps {
  /** Number of x-axis label placeholders, e.g. days or months. */
  xTicks?: number
  /** Plot-area height class, matched to the real chart's. */
  plotClassName?: string
}

/**
 * Placeholder with the real line chart's footprint (y-axis labels, plot
 * area, x-axis labels) so the card doesn't change height when data lands.
 */
export function ChartSkeleton({ xTicks = 12, plotClassName = "h-48" }: ChartSkeletonProps) {
  return (
    <div className="mt-2 flex gap-3">
      <div className="flex w-10 shrink-0 flex-col justify-between py-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-2.5 w-9" />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <div className="relative">
          <Skeleton className={`w-full rounded-xl ${plotClassName}`} />
          <div className="absolute inset-0 flex items-center justify-center">
            <SlowLoadingQuip />
          </div>
        </div>
        <div className="flex justify-between">
          {Array.from({ length: xTicks }, (_, i) => (
            <Skeleton key={i} className="h-2.5 w-6" />
          ))}
        </div>
      </div>
    </div>
  )
}
