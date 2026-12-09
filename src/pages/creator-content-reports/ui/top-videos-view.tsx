import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Check, ExternalLink } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { fetchTopContent } from "@/shared/api/top-performers"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { TableErrorRow } from "@/shared/ui/error-state"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { useBrandName } from "@/shared/model/brands"

export function TopVideosView({ brand }: { brand: string }) {
  const brandName = useBrandName()
  const [sortOrder, setSortOrder] = React.useState<string>("rank")

  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["top-performers-content", brand, "video"],
    queryFn: () => fetchTopContent(brand, "video"),
    enabled: Boolean(brand),
    // Switching brand keeps the last one on screen (dimmed) until the new one lands.
    placeholderData: keepPreviousData,
  })

  const items = data?.items ?? []

  const displayItems = React.useMemo(() => {
    const list = [...items]
    if (sortOrder === "high_to_low") return list.sort((a, b) => b.views - a.views)
    if (sortOrder === "low_to_high") return list.sort((a, b) => a.views - b.views)
    return list.sort((a, b) => a.rank - b.rank)
  }, [items, sortOrder])

  return (
    <div
      className={`flex flex-col gap-6 transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}
    >
      {/* Table Container Card */}
      <div className="rounded-xl border border-border/80 bg-card p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Top 3 Official Videos Performance — {brandName(brand)}
            </h3>
            <p className="text-xs text-muted-foreground">This calendar year</p>
          </div>

          <Select value={sortOrder} onValueChange={(val) => val && setSortOrder(val)}>
            <SelectTrigger className="h-9 min-w-[150px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>
                {(val: string) => (
                  <span>
                    {val === "rank"
                      ? "Sort: Rank"
                      : val === "high_to_low"
                      ? "Sort: View High to Low"
                      : "Sort: View Low to High"}
                  </span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="w-max">
              <SelectItem value="rank">Sort: Rank</SelectItem>
              <SelectItem value="high_to_low">Sort: View High to Low</SelectItem>
              <SelectItem value="low_to_high">Sort: View Low to High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Top 3 Videos Table */}
        <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
          <div className="max-h-[calc(100vh-13rem)] overflow-auto">
            <table className="sticky-first-col w-full min-w-[880px] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  <th className="py-3.5 px-4">Rank</th>
                  <th className="py-3.5 px-4">Post Date</th>
                  <th className="py-3.5 px-4">Link</th>
                  <th className="py-3.5 px-4">Content Pillar</th>
                  <th className="py-3.5 px-4">View</th>
                  <th className="py-3.5 px-4">Comment</th>
                  <th className="py-3.5 px-4">Save</th>
                  <th className="py-3.5 px-4">Share</th>
                  <th className="py-3.5 px-4">View to Save %</th>
                  <th className="py-3.5 px-4 text-center">Has Ads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-[12.5px]">
                {isLoading ? (
                  <TableSkeletonRows columns={10} actionColumn={false} rows={10} />
                ) : error ? (
                  <TableErrorRow columns={10} error={error} fallback="Failed to load Top Official Videos" onRetry={() => refetch()} />
                ) : displayItems.length === 0 ? (
                  <TableEmptyRow columns={10} title={`No Video Posts with View Data for ${brandName(brand)} This Year`} />
                ) : (
                  displayItems.map((row, idx) => {
                    const href = row.link
                      ? row.link.startsWith("http")
                        ? row.link
                        : `https://${row.link}`
                      : null

                    return (
                      <tr
                        key={row.rank}
                        className={`transition-colors hover:bg-muted/40 ${idx % 2 === 1 ? "bg-muted/50" : ""}`}
                      >
                        <td className="py-3 px-4 font-bold text-foreground">#{row.rank}</td>
                        <td className="py-3 px-4 font-normal text-foreground">{row.postDate}</td>
                        <td className="py-3 px-4 font-normal">
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-primary hover:underline group"
                            >
                              <span className="truncate max-w-[190px]">{row.link}</span>
                              <ExternalLink className="size-3 shrink-0 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground font-normal">
                          {row.contentPillar ?? "—"}
                        </td>
                        <td className="py-3 px-4 font-normal text-foreground">{row.views.toLocaleString()}</td>
                        <td className="py-3 px-4 text-muted-foreground font-normal">{row.comments}</td>
                        <td className="py-3 px-4 text-muted-foreground font-normal">{row.saves}</td>
                        <td className="py-3 px-4 text-muted-foreground font-normal">{row.shares}</td>
                        <td className="py-3 px-4 font-normal text-foreground">
                          {row.viewToSavePct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-center font-normal text-foreground">
                          {row.hasAds ? (
                            <span className="inline-flex items-center justify-center text-foreground font-bold">
                              <Check className="size-4 stroke-[2.5]" />
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
