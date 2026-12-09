import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Eye } from "lucide-react"
import { fetchKolPerformance, type KolPerformanceEntry } from "@/shared/api/kol-performance"
import { useBrandName, useBrandCodes } from "@/shared/model/brands"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import { Pagination } from "@/shared/ui/pagination"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { usePagination } from "@/shared/lib/use-pagination"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import {
  costLabelFor,
  costOf,
  entryTypeLabel,
  platformLabel,
  productLabelOf,
} from "../model/entry-display"
import { AssignmentDetailModal } from "./assignment-detail-modal"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useSort } from "@/shared/lib/use-sort"
import { SortableTh } from "@/shared/ui/sortable-th"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

const ENTRY_TYPE_OPTIONS = [
  { value: "all", label: "All Types" },
  { value: "paid", label: "Paid" },
  { value: "barter", label: "Barter" },
  { value: "affiliate_creator", label: "Affiliate" },
]

export function KolAssignmentsPage() {
  const brandName = useBrandName()
  const brandOptions = useBrandCodes(true)
  const [selectedBrand, setSelectedBrand] = React.useState<string>("all")
  const [selectedType, setSelectedType] = React.useState<string>("all")
  // The selects update instantly; only the query waits for clicks to settle.
  const debouncedBrand = useDebouncedValue(selectedBrand, 500)
  const debouncedType = useDebouncedValue(selectedType, 500)

  // One round = one row here — this is the Excel-imported performance
  // data (kol_performance_entries), not a form for staff to add rounds by
  // hand (that path was decided against; see kol-product-shipments'
  // own "List/View only" doc comment for the same scope cut).
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["kol-performance", debouncedBrand, debouncedType],
    queryFn: () =>
      fetchKolPerformance({
        brand: debouncedBrand === "all" ? undefined : debouncedBrand,
        entryType: debouncedType === "all" ? undefined : debouncedType,
      }),
    // A new filter keeps the current rows on screen (dimmed) until the
    // filtered ones land, instead of flashing back to skeleton rows.
    placeholderData: keepPreviousData,
  })

  const entries = data ?? []
  const hasActiveFilters = selectedBrand !== "all" || selectedType !== "all"
  const handleClearFilters = () => {
    setSelectedBrand("all")
    setSelectedType("all")
  }

  const num = (v: string | number | null) => (v === null || v === "" ? null : Number(v))
  const { sorted, sort, toggle: toggleSort } = useSort(entries, {
    creator: (r) => r.creatorAccountName,
    brand: (r) => brandName(r.brand),
    type: (r) => entryTypeLabel(r.entryType),
    status: (r) => r.roundStatus,
    cost: (r) => costOf(r),
    impressions: (r) => num(r.impressions),
    engagement: (r) => num(r.engagement),
    comments: (r) => r.comments,
    shares: (r) => r.shares,
    saves: (r) => r.saves,
    product: (r) => productLabelOf(r),
  })
  const { page, pageSize, paginatedItems, setPage, setPageSize } = usePagination(sorted)

  const [detailEntry, setDetailEntry] = React.useState<KolPerformanceEntry | null>(null)
  const [isDetailOpen, setIsDetailOpen] = React.useState(false)

  const handleOpenDetail = (row: KolPerformanceEntry) => {
    setDetailEntry(row)
    setIsDetailOpen(true)
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            KOL Assignments
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Every performance round by creator, from the latest Excel import
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={selectedBrand} onValueChange={(val) => val && setSelectedBrand(val)}>
            <SelectTrigger className="h-9 min-w-[110px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>
                {(val: string) => (val === "all" ? "Brand: All" : `Brand: ${brandName(val)}`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[130px]">
              <SelectItem value="all">All</SelectItem>
              {brandOptions.map((b) => (
                <SelectItem key={b} value={b}>
                  {brandName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedType} onValueChange={(val) => val && setSelectedType(val)}>
            <SelectTrigger className="h-9 min-w-[130px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>
                {(val: string) => ENTRY_TYPE_OPTIONS.find((o) => o.value === val)?.label ?? val}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[140px]">
              {ENTRY_TYPE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear filters — always shown, disabled until something is filtered */}
          <ClearFilterButton active={hasActiveFilters} onClick={handleClearFilters} />
        </div>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[1140px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <SortableTh label="Creator" sortKey="creator" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Brand" sortKey="brand" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Type" sortKey="type" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Status" sortKey="status" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Rate Card" sortKey="cost" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Product" sortKey="product" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Impression" sortKey="impressions" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Engagement" sortKey="engagement" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Comment" sortKey="comments" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Share" sortKey="shares" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Save" sortKey="saves" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <th className="py-2.5 px-4 font-semibold">Updated By</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
              {isLoading ? (
                <TableSkeletonRows columns={13} rows={8} />
              ) : isError ? (
                <TableErrorRow columns={13} error={error} fallback="Failed to load KOL assignments" onRetry={() => refetch()} />
              ) : paginatedItems.length > 0 ? (
                paginatedItems.map((row, idx) => {
                  const cost = costOf(row)
                  const product = productLabelOf(row)
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleOpenDetail(row)}
                      className={`cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/30 ${
                        idx % 2 === 1 ? "bg-muted/50" : ""
                      }`}
                    >
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.creatorAccountName || "—"}
                        <span className="ml-1.5 text-muted-foreground">
                          ({platformLabel(row.creatorPlatform)})
                        </span>
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {brandName(row.brand)}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {entryTypeLabel(row.entryType)}
                      </td>
                      <td className="py-3 px-4 font-normal text-muted-foreground whitespace-nowrap">
                        {row.roundStatus || "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {cost !== null ? formatBahtCompact(cost) : "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground max-w-[200px] truncate" title={product ?? undefined}>
                        {product ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.impressions ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.engagement ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.comments ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.shares ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground whitespace-nowrap">
                        {row.saves ?? "—"}
                      </td>
                      <td className="py-3 px-4 font-normal text-foreground">
                        <UpdatedByCell by={row.updatedBy} at={row.updatedAt} />
                      </td>
                      <td className="py-3 px-4 font-normal">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenDetail(row)
                          }}
                          title="View Assignment Details"
                          className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                        >
                          <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <TableEmptyRow columns={13} title={hasActiveFilters ? "No Assignments Match the Selected Filters" : "No KOL Assignments Yet"} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={entries.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <AssignmentDetailModal
        isOpen={isDetailOpen}
        entry={detailEntry}
        costLabel={detailEntry ? costLabelFor(detailEntry.entryType) : ""}
        onClose={() => setIsDetailOpen(false)}
      />
    </div>
  )
}
