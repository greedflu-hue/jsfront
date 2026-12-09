import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Eye, Pencil, BarChart2, Check, ExternalLink } from "lucide-react"
import { Switch } from "@/shared/ui/switch"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import { useYesterdayToggle } from "@/shared/lib/use-yesterday-toggle"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { DateRangeFilter, type DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { Pagination } from "@/shared/ui/pagination"
import { useServerPagination } from "@/shared/lib/use-server-pagination"
import { fetchContentGraphicItems } from "@/shared/api/content-graphic"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import type { ContentItem } from "../model/types"
import { toContentItem, contentPlatformDisplayToCode, toPostHref } from "../model/to-content-item"
import { ContentFormModal } from "./content-form-modal"
import { ContentDetailModal } from "./content-detail-modal"
import { ContentFillResultModal } from "./content-fill-result-modal"
import { ContentFiltersPopover, type ContentFiltersState } from "./content-filters-popover"
import { TableErrorRow } from "@/shared/ui/error-state"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

// View-only for now (requirement 2026-10-01): the Actions column shows
// just View, and the detail modal has no Edit Content button. Flip to
// true to bring the Edit / Fill Results buttons back —
// their handlers and modals are all still wired.
const CAN_EDIT = false

const DEFAULT_FILTERS: ContentFiltersState = {
  platform: "All",
}
interface DateGroupRow {
  dateGroup: string
  items: ContentItem[]
}

export function ContentGraphicPage() {
  const brandName = useBrandName()
  const [selectedBrand, setSelectedBrand] = React.useState<string>("All")
  // Debounced so the pill selection itself still reacts instantly, and
  // only the fetch it drives waits ~0.5s after the last change.
  const debouncedBrand = useDebouncedValue(selectedBrand, 500)
  // The pills are visible (and pickable) immediately, unlike the old
  // dropdown that only loaded brand codes once opened.
  const brandCodes = useBrandCodes(true)
  const BRAND_OPTIONS = ["All", ...brandCodes]
  const [filters, setFilters] = React.useState<ContentFiltersState>(DEFAULT_FILTERS)
  // Debounced so the Platform select itself still reacts instantly, and
  // only the fetch it drives waits ~0.5s after the last change.
  const debouncedFilters = useDebouncedValue(filters, 500)
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>({
    startDate: "",
    endDate: "",
  })
  const debouncedDateRange = useDebouncedValue(dateRange, 500)
  const { isYesterdayOnly, toggle: handleToggleYesterday } = useYesterdayToggle(
    dateRange,
    setDateRange
  )

  // brand/platform/date range are real server-side filters — GET
  // /content-graphic takes them directly ("TikTok" and "TikTok/Reels" are
  // now distinct platform options, matching the API's separate
  // "tiktok"/"tiktok_reels" codes 1:1 — see to-content-item.ts).
  // Paginated server-side, newest postDate first. Pillar/format/status
  // filters, the Compare option and its totals bar are gone for now: the
  // endpoint has no params for them, and filtering or totalling one page
  // would be wrong — they come back once the backend supports them.
  const filterParams = {
    brand: debouncedBrand !== "All" ? debouncedBrand : undefined,
    platform:
      debouncedFilters.platform !== "All"
        ? contentPlatformDisplayToCode(debouncedFilters.platform)
        : undefined,
    startDate: debouncedDateRange.startDate || undefined,
    endDate: debouncedDateRange.endDate || undefined,
  }
  const { page, pageSize, setPage, setPageSize } = useServerPagination(filterParams)
  const queryParams = { ...filterParams, page, limit: pageSize }

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["content-graphic", queryParams],
    queryFn: () => fetchContentGraphicItems(queryParams),
    placeholderData: keepPreviousData,
  })

  const [items, setItems] = React.useState<ContentItem[]>([])
  React.useEffect(() => {
    if (data) setItems(data.data.map(toContentItem))
  }, [data])

  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(false)
  const [formMode, setFormMode] = React.useState<"add" | "edit">("add")
  const [activeItem, setActiveItem] = React.useState<ContentItem | null>(null)

  const [isDetailOpen, setIsDetailOpen] = React.useState<boolean>(false)
  const [detailItem, setDetailItem] = React.useState<ContentItem | null>(null)

  const [isFillResultOpen, setIsFillResultOpen] = React.useState<boolean>(false)
  const [fillResultItem, setFillResultItem] = React.useState<ContentItem | null>(null)

  const groupedRows = React.useMemo<DateGroupRow[]>(() => {
    const groups: DateGroupRow[] = []
    for (const item of items) {
      const last = groups[groups.length - 1]
      if (last && last.dateGroup === item.dateGroup) {
        last.items.push(item)
      } else {
        groups.push({ dateGroup: item.dateGroup, items: [item] })
      }
    }
    return groups
  }, [items])

  // Whether the empty state below is because of an active filter choice,
  // or because there's simply nothing to show yet — the message shouldn't
  // blame a filter the user never touched.
  const hasActiveFilters =
    selectedBrand !== "All" ||
    debouncedFilters.platform !== "All" ||
    dateRange.startDate !== "" ||
    dateRange.endDate !== ""
  const emptyStateMessage = hasActiveFilters
    ? "No Content Matches the Selected Filters"
    : "No Content Yet"

  const handleClearFilters = () => {
    setSelectedBrand("All")
    setFilters(DEFAULT_FILTERS)
    setDateRange({ startDate: "", endDate: "" })
  }

  const handleOpenEdit = (item: ContentItem) => {
    setFormMode("edit")
    setActiveItem(item)
    setIsFormOpen(true)
  }

  const handleOpenDetail = (item: ContentItem) => {
    setDetailItem(item)
    setIsDetailOpen(true)
  }

  const handleEditFromDetail = (item: ContentItem) => {
    setIsDetailOpen(false)
    handleOpenEdit(item)
  }

  const handleOpenFillResult = (item: ContentItem) => {
    setFillResultItem(item)
    setIsFillResultOpen(true)
  }

  const handleSaveItem = (saved: ContentItem) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === saved.id)
      if (exists) {
        return prev.map((i) => (i.id === saved.id ? saved : i))
      }
      return [saved, ...prev]
    })
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
              Content Graphic
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Content calendar the team runs in-house
            </p>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* All / Yesterday shortcut onto the date range filter below */}
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className={isYesterdayOnly ? "text-muted-foreground" : "text-foreground"}>
                All
              </span>
              <Switch checked={isYesterdayOnly} onCheckedChange={handleToggleYesterday} />
              <span className={isYesterdayOnly ? "text-foreground" : "text-muted-foreground"}>
                Yesterday
              </span>
            </div>

            {/* Date Range Filter */}
            <DateRangeFilter
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onChange={setDateRange}
            />

            {/* Platform Filter */}
            <ContentFiltersPopover filters={filters} onChange={setFilters} />

            {/* Clear filters — always shown, disabled until something is filtered */}
            <ClearFilterButton active={hasActiveFilters} onClick={handleClearFilters} />
          </div>
        </div>

        {/* Brand Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {BRAND_OPTIONS.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setSelectedBrand(b)}
              className={`flex h-8 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] ${
                selectedBrand === b
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted/50"
              }`}
            >
              {b === "All" ? b : brandName(b)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[1050px] text-left text-xs">
            {/* Table Header */}
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                {/* pl-10 matches the Brand cells below — indented so the date
                group header is the only thing flush left, same as Daily Sales. */}
                <th className="py-2.5 pr-4 pl-10 font-semibold">Brand</th>
                <th className="py-2.5 px-4 font-semibold">Content Pillar</th>
                <th className="py-2.5 px-4 font-semibold">Platform</th>
                <th className="py-2.5 px-4 font-semibold">Format</th>
                <th className="py-2.5 px-4 font-semibold">Content</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Ads</th>
                <th className="py-2.5 px-4 font-semibold">Link to Post</th>
                <th className="py-2.5 px-4 font-semibold">Updated By</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {isLoading ? (
                <TableSkeletonRows columns={10} groups={2} />
              ) : isError ? (
                <TableErrorRow columns={10} error={error} fallback="Failed to load content graphic items" onRetry={() => refetch()} />
              ) : groupedRows.length > 0 ? (
                groupedRows.map((group) => (
                  <React.Fragment key={group.dateGroup}>
                    {/* Same date band as Daily Sales; the label sits in a
                        span so sticky-first-col can pin it while the table
                        scrolls sideways. */}
                    <tr className="border-y border-border/80 bg-muted/40">
                      <td colSpan={10} className="py-2 px-4">
                        <span className="text-[12.5px] font-semibold text-foreground">{group.dateGroup}</span>
                      </td>
                    </tr>

                    {group.items.map((row, idx) => (
                      <tr
                        key={row.id}
                        onClick={() => handleOpenDetail(row)}
                        className={`cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/30 ${
                          idx % 2 === 1 ? "bg-muted/50" : ""
                        }`}
                      >
                        <td className="py-2.5 pr-4 pl-10 font-normal text-foreground">
                          {brandName(row.brand)}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          {row.contentPillar ?? "—"}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          {row.platform}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          {row.format ?? "—"}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          {row.content}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          {row.status ?? "—"}
                        </td>
                        <td className="py-2.5 px-4 font-normal">
                          {row.hasAds ? (
                            <Check className="size-3.5 text-foreground" />
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-normal">
                          {row.linkToPost ? (
                            // stopPropagation so opening the post doesn't
                            // also open the row's detail modal behind it.
                            <a
                              href={toPostHref(row.linkToPost)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title={row.linkToPost}
                              className="group/link inline-flex items-center gap-1 font-semibold text-primary hover:underline underline-offset-2"
                            >
                              Open Post
                              <ExternalLink className="size-3 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-normal text-foreground">
                          <UpdatedByCell by={row.lastUpdatedBy} at={row.lastUpdatedAt} />
                        </td>
                        <td className="py-2.5 px-4 font-normal">
                          <div className="flex items-center gap-1.5">
                            {/* View */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleOpenDetail(row)
                              }}
                              title="View Content Detail"
                              className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                            >
                              <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                            </button>

                            {CAN_EDIT && (
                              <>
                                {/* Edit */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleOpenEdit(row)
                                  }}
                                  title="Edit Content"
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                                >
                                  <Pencil className="size-3.5" />
                                </button>

                                {/* Fill Result */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleOpenFillResult(row)
                                  }}
                                  title="Fill Content Results"
                                  className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600 dark:hover:border-amber-900/60 dark:hover:bg-amber-950/30 dark:hover:text-amber-400"
                                >
                                  <BarChart2 className="size-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              ) : (
                <TableEmptyRow columns={10} title={emptyStateMessage} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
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

      {/* Modals */}
      <ContentFormModal
        isOpen={isFormOpen}
        mode={formMode}
        item={activeItem}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveItem}
      />

      <ContentDetailModal
        isOpen={isDetailOpen}
        item={detailItem}
        onClose={() => setIsDetailOpen(false)}
        onEdit={CAN_EDIT ? handleEditFromDetail : undefined}
      />

      <ContentFillResultModal
        isOpen={isFillResultOpen}
        item={fillResultItem}
        onClose={() => setIsFillResultOpen(false)}
        onSave={handleSaveItem}
      />
    </div>
  )
}
