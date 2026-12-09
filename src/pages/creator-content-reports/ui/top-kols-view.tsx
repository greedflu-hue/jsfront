import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { fetchTopKols, type TopKolMonth } from "@/shared/api/top-performers"
import { formatBahtFull } from "@/shared/lib/format-baht"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { Skeleton } from "@/shared/ui/skeleton"
import { ChartSkeleton } from "@/shared/ui/chart-skeleton"
import { SingleMetricTrendChart } from "./single-metric-trend-chart"
import { TableErrorRow } from "@/shared/ui/error-state"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { useBrandName } from "@/shared/model/brands"
import { SlidingIndicator, useSlidingIndicator } from "@/shared/ui/sliding-indicator"

export function TopKolsView({ brand }: { brand: string }) {
  const brandName = useBrandName()
  const [selectedRank, setSelectedRank] = React.useState(1)
  const rankRef = React.useRef<HTMLDivElement>(null)
  const rankIndicator = useSlidingIndicator(rankRef, '[data-active="true"]', [selectedRank])
  const [sortOrder, setSortOrder] = React.useState<string>("month_order")

  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["top-performers-kols", brand, "paid"],
    queryFn: () => fetchTopKols(brand, "paid"),
    enabled: Boolean(brand),
    // Switching brand keeps the last one on screen (dimmed) until the new one lands.
    placeholderData: keepPreviousData,
  })

  const kols = data?.kols ?? []
  const currentKol = kols.find((k) => k.rank === selectedRank) ?? kols[0]

  const displayMonths = React.useMemo(() => {
    const months = currentKol?.months ?? []
    const list = [...months]
    if (sortOrder === "high_to_low") return list.sort((a, b) => b.impressions - a.impressions)
    if (sortOrder === "low_to_high") return list.sort((a, b) => a.impressions - b.impressions)
    return list
  }, [currentKol, sortOrder])

  return (
    <div
      className={`flex flex-col gap-6 transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}
    >
      {/* Performance Card Container */}
      <div className="flex flex-col gap-5 rounded-xl border border-border/80 bg-card p-6 shadow-xs">
        {/* Card Header matching Figma */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Top 3 Paid KOLs Performance — {brandName(brand)}
            </h2>
            <p className="text-xs text-muted-foreground">
              {currentKol
                ? `Rank ${currentKol.rank} · ${currentKol.creator} · Total GMV ${formatBahtFull(currentKol.totalGmv)}`
                : "Rank —"}{" "}
              · Monthly, Jan - Dec
            </p>
          </div>

          {/* Controls: Sort and Rank Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={sortOrder} onValueChange={(val) => val && setSortOrder(val)}>
              <SelectTrigger className="h-9 min-w-[150px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
                <SelectValue>
                  {(val: string) => (
                    <span>
                      {val === "month_order"
                        ? "Sort: Month Order"
                        : val === "high_to_low"
                        ? "Sort: Impr./View High to Low"
                        : "Sort: Impr./View Low to High"}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end" className="w-max">
                <SelectItem value="month_order">Sort: Month Order</SelectItem>
                <SelectItem value="high_to_low">Sort: Impr./View High to Low</SelectItem>
                <SelectItem value="low_to_high">Sort: Impr./View Low to High</SelectItem>
              </SelectContent>
            </Select>

            {/* Rank Switcher Buttons */}
            <div ref={rankRef} className="relative flex items-center gap-1.5">
              {/* One highlight that slides to the picked rank. */}
              <SlidingIndicator box={rankIndicator} className="rounded-lg bg-primary shadow-xs shadow-primary/25" />
              {[1, 2, 3].map((rank) => {
                const isActive = selectedRank === rank
                const kol = kols.find((k) => k.rank === rank)
                return (
                  <button
                    key={rank}
                    type="button"
                    data-active={isActive}
                    disabled={!kol}
                    onClick={() => setSelectedRank(rank)}
                    className={`relative z-10 flex h-9 cursor-pointer items-center rounded-lg border px-3.5 text-xs font-bold transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${
                      isActive
                        ? "border-transparent text-primary-foreground"
                        : "border-border text-foreground hover:bg-muted/50"
                    }`}
                  >
                    Paid KOL {rank}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 12-Month Performance Table */}
        <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
          <div className="max-h-[calc(100vh-13rem)] overflow-auto">
            <table className="sticky-first-col w-full min-w-[880px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  <th className="py-3.5 px-4">Month</th>
                  <th className="py-3.5 px-4">Creator</th>
                  <th className="py-3.5 px-4">Creator's Cost</th>
                  <th className="py-3.5 px-4">Impr./View</th>
                  <th className="py-3.5 px-4">Comment</th>
                  <th className="py-3.5 px-4">Save</th>
                  <th className="py-3.5 px-4">Share</th>
                  <th className="py-3.5 px-4">CPM</th>
                </tr>
              </thead>
              <tbody key={selectedRank} className="divide-y divide-border/50 text-[12.5px]">
                {isLoading ? (
                  <TableSkeletonRows columns={8} actionColumn={false} rows={12} />
                ) : error ? (
                  <TableErrorRow columns={8} error={error} fallback="Failed to load Top Paid KOLs" onRetry={() => refetch()} />
                ) : !currentKol ? (
                  <TableEmptyRow columns={8} title={`No Paid KOL Data for ${brandName(brand)} This Year`} />
                ) : (
                  displayMonths.map((row: TopKolMonth, idx) => (
                    <tr
                      key={row.month}
                      className={`transition-colors hover:bg-muted/40 ${idx % 2 === 1 ? "bg-muted/50" : ""}`}
                    >
                      <td className="py-3 px-4 font-normal text-foreground">{row.month}</td>
                      <td className="py-3 px-4 font-normal text-foreground">{currentKol.creator}</td>
                      <td className="py-3 px-4 font-normal text-foreground">{formatBahtFull(row.cost)}</td>
                      <td className="py-3 px-4 font-normal text-foreground">{row.impressions.toLocaleString()}</td>
                      <td className="py-3 px-4 text-muted-foreground font-normal">{row.comments}</td>
                      <td className="py-3 px-4 text-muted-foreground font-normal">{row.saves}</td>
                      <td className="py-3 px-4 text-muted-foreground font-normal">{row.shares}</td>
                      <td className="py-3 px-4 font-normal text-foreground">{formatBahtFull(row.cpv)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Impr./View Trend Chart */}
      {isLoading ? (
        <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
          <Skeleton className="h-4 w-32" />
          <ChartSkeleton />
        </div>
      ) : currentKol && (
        <SingleMetricTrendChart
          title="Impr./View Trend"
          months={currentKol.months.map((m) => m.month)}
          values={currentKol.months.map((m) => m.impressions)}
        />
      )}
    </div>
  )
}
