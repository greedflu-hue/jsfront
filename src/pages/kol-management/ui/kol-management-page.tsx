import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ExternalLink, Eye } from "lucide-react"
import { fetchCreators, type Creator } from "@/shared/api/creators"
import { Pagination } from "@/shared/ui/pagination"
import { useServerPagination } from "@/shared/lib/use-server-pagination"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { KolDetailModal } from "./kol-detail-modal"
import { picNames, platformLabel, profileUrl, tierLabel } from "../model/creator-display"
import { TableErrorRow } from "@/shared/ui/error-state"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

export function KolManagementPage() {
  // GET /creators on jsw-sales-ops/core, paginated server-side — one
  // request per page. One row per creator account (a single platform
  // each); PIC comes from the account's active brand campaigns. Column
  // sorting is gone for now: the endpoint has no sort param, and sorting
  // one page of 1,700+ accounts would be misleading.
  const { page, pageSize, setPage, setPageSize } = useServerPagination(null)
  const queryParams = { page, limit: pageSize }
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["creators", queryParams],
    queryFn: () => fetchCreators(queryParams),
    // Keep the current page on screen while the next one loads, instead of
    // flashing back to the skeleton on every page change.
    placeholderData: keepPreviousData,
  })

  const paginatedItems = data?.data ?? []

  const [detailKol, setDetailKol] = React.useState<Creator | null>(null)
  const [isDetailOpen, setIsDetailOpen] = React.useState<boolean>(false)

  const handleOpenDetail = (row: Creator) => {
    setDetailKol(row)
    setIsDetailOpen(true)
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            KOL Management
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Roster of creator accounts and their channels
          </p>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[780px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <th className="py-2.5 px-4 font-semibold">Account</th>
                <th className="py-2.5 px-4 font-semibold">Followers</th>
                <th className="py-2.5 px-4 font-semibold">Tier</th>
                <th className="py-2.5 px-4 font-semibold">Channel</th>
                <th className="py-2.5 px-4 font-semibold">PIC</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {isLoading ? (
                <TableSkeletonRows columns={6} rows={6} />
              ) : isError ? (
                <TableErrorRow columns={6} error={error} fallback="Failed to load KOLs" onRetry={() => refetch()} />
              ) : paginatedItems.length > 0 ? (
                paginatedItems.map((row: Creator, idx) => {
                  const pics = picNames(row)
                  const url = profileUrl(row)

                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleOpenDetail(row)}
                      className={`cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/30 ${
                        idx % 2 === 1 ? "bg-muted/50" : ""
                      }`}
                    >
                      <td className="py-3 px-4 font-normal text-foreground">
                        {url ? (
                          // stopPropagation so following the link doesn't
                          // also open the row's detail modal behind it.
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={`Open ${platformLabel(row.platform)} Profile`}
                            className="group/link inline-flex items-center gap-1 hover:text-primary hover:underline underline-offset-2"
                          >
                            {row.accountName}
                            <ExternalLink className="size-3 text-muted-foreground transition-colors group-hover/link:text-primary" />
                          </a>
                        ) : (
                          row.accountName || "—"
                        )}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground">
                        {row.followerCount != null ? row.followerCount.toLocaleString() : "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground">{tierLabel(row.tier)}</td>
                      <td className="py-3 px-4 font-normal text-foreground">{platformLabel(row.platform)}</td>
                      <td className={`py-3 px-4 font-normal ${pics.length ? "text-foreground" : "text-muted-foreground"}`}>
                        {pics.length ? pics.join(", ") : "—"}
                      </td>
                      <td className="py-3 px-4 font-normal">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenDetail(row)
                          }}
                          title="View KOL Details"
                          className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                        >
                          <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <TableEmptyRow columns={6} title="No KOLs Yet" description="Creator accounts show up here once they're added or imported." />
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={data?.meta.total ?? 0}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <KolDetailModal
        isOpen={isDetailOpen}
        kol={detailKol}
        onClose={() => setIsDetailOpen(false)}
      />
    </div>
  )
}
