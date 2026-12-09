import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Eye } from "lucide-react"
// Pencil, Plus — re-add these when the Edit / Add Yesterday's Entry
// buttons below are turned back on.
import { Switch } from "@/shared/ui/switch"
import { DateRangeFilter, type DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { Pagination } from "@/shared/ui/pagination"
import { useServerPagination } from "@/shared/lib/use-server-pagination"
import { fetchDailySales, type DailySalesGroup } from "@/shared/api/daily-sales"
import { formatCurrency } from "@/shared/lib/format-currency"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { type DailySalesEntry } from "../model/types"
import { DailySalesEntryModal } from "./daily-sales-entry-modal"
import { DailySalesViewModal } from "./daily-sales-view-modal"
import { formatDayDate } from "@/shared/lib/iso-date"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableErrorRow } from "@/shared/ui/error-state"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

// Local copy of date-range-filter.tsx's own toIsoDate — not imported from
// there since that component is intentionally left untouched.
function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

// ROAS is computed here (adsGmv / adsExpense), not sent by the API — same
// "never store what's derivable" rule the backend's own aggregation
// already follows. gmv/adsGmv/adsExpense keep the API's real decimals
// (formatCurrency, 2 places) instead of rounding them away.
function toDailySalesEntry(g: DailySalesGroup): DailySalesEntry {
  const roas = g.adsExpense > 0 ? g.adsGmv / g.adsExpense : 0
  return {
    id: `${g.brand}_${g.date}`,
    brand: g.brand,
    brandCode: g.brand,
    date: g.date,
    dateGroup: formatDayDate(g.date),
    gmv: `฿${formatCurrency(g.gmv)}`,
    rawGmv: g.gmv,
    adsGmv: `฿${formatCurrency(g.adsGmv)}`,
    adsExpense: `฿${formatCurrency(g.adsExpense)}`,
    roas: `${roas.toFixed(2)}x`,
    rawRoas: roas,
    updatedBy: g.updatedBy ?? undefined,
    updatedAt: g.updatedAt ?? undefined,
  }
}

/** Range totals for the Compare bar — ROAS recomputed from the sums, not averaged per row. */
export function DailySalesPage() {
  const [selectedBrand, setSelectedBrand] = React.useState<string>("All")
  // Debounced so the pill selection itself still reacts instantly, and
  // only the fetch it drives waits ~0.5s after the last change.
  const debouncedBrand = useDebouncedValue(selectedBrand, 500)
  // The pills are visible (and pickable) immediately, unlike the old
  // dropdown that only loaded brand codes once opened — so this is
  // unconditionally enabled now.
  const brandCodes = useBrandCodes(true)
  const brandName = useBrandName()
  const brandFilterOptions = ["All", ...brandCodes]
  // Empty until the user picks a Start/End date — until then, no date
  // filter is applied at all and every fetched entry shows, cut only by
  // pagination. Debounced so picking both bounds in quick succession
  // doesn't fire two fetches.
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>({
    startDate: "",
    endDate: "",
  })
  const debouncedDateRange = useDebouncedValue(dateRange, 500)

  // "All / Yesterday" is a shortcut onto the same date-range filter above
  // (not a separate filter axis) — flipping to Yesterday sets the range to
  // just that one day; flipping back to All clears it. Derived from
  // dateRange rather than its own state, so switching the range some other
  // way (e.g. via the date popover) naturally falls back to "All" instead
  // of the two getting out of sync.
  const yesterdayIso = React.useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return toIsoDate(d)
  }, [])
  const isYesterdayOnly = dateRange.startDate === yesterdayIso && dateRange.endDate === yesterdayIso
  const handleToggleYesterday = (checked: boolean) => {
    setDateRange(checked ? { startDate: yesterdayIso, endDate: yesterdayIso } : { startDate: "", endDate: "" })
  }

  // brand/startDate/endDate are now real server-side filters — GET
  // /daily-sales takes them directly, so each change (once debounced)
  // refetches instead of re-filtering an already-fetched set.
  const filterParams = {
    brand: debouncedBrand !== "All" ? debouncedBrand : undefined,
    startDate: debouncedDateRange.startDate || undefined,
    endDate: debouncedDateRange.endDate || undefined,
  }
  // Paginated server-side by row (one brand+date each), newest date first.
  // The Compare option, its summary bar and the per-day "N brands · ฿X"
  // totals are gone for now: they summed every matching row, and the API
  // only hands back one page — they need a totals field from the backend.
  const { page, pageSize, setPage, setPageSize } = useServerPagination(filterParams)
  const queryParams = { ...filterParams, page, limit: pageSize }

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["daily-sales", queryParams],
    queryFn: () => fetchDailySales(queryParams),
    placeholderData: keepPreviousData,
  })

  const [entries, setEntries] = React.useState<DailySalesEntry[]>([])
  React.useEffect(() => {
    if (data) setEntries(data.data.map(toDailySalesEntry))
  }, [data])

  // Modal State
  const [modalState, setModalState] = React.useState<{
    isOpen: boolean
    mode: "add" | "edit" | "view"
    entry: DailySalesEntry | null
  }>({
    isOpen: false,
    mode: "add",
    entry: null,
  })

  // const handleOpenAdd = () => {
  //   setModalState({
  //     isOpen: true,
  //     mode: "add",
  //     entry: null,
  //   })
  // }

  const handleOpenView = (entry: DailySalesEntry) => {
    setModalState({
      isOpen: true,
      mode: "view",
      entry,
    })
  }

  const handleSaveEntry = (savedEntry: DailySalesEntry) => {
    setEntries((prev) => {
      const existsIndex = prev.findIndex((e) => e.id === savedEntry.id)
      if (existsIndex >= 0) {
        const next = [...prev]
        next[existsIndex] = savedEntry
        return next
      }
      return [savedEntry, ...prev]
    })
  }

  // Whether the empty state below is because of an active filter choice, or
  // because there's simply nothing to show yet — the message shouldn't
  // blame a filter the user never touched.
  const hasActiveFilters =
    selectedBrand !== "All" || dateRange.startDate !== "" || dateRange.endDate !== ""
  const handleClearFilters = () => {
    setSelectedBrand("All")
    setDateRange({ startDate: "", endDate: "" })
  }
  const emptyStateMessage = hasActiveFilters
    ? "No Daily Sales Entries Match the Selected Filters"
    : "No Daily Sales Entries Yet"

  const todayIso = React.useMemo(() => toIsoDate(new Date()), [])

  // Group this page's rows by date, keeping the API's newest-first order.
  // A day can straddle two pages; its header then simply repeats.
  const groupedEntries = React.useMemo(() => {
    const groups: { date: string; items: DailySalesEntry[] }[] = []
    for (const item of entries) {
      const last = groups[groups.length - 1]
      if (last && last.date === item.date) last.items.push(item)
      else groups.push({ date: item.date, items: [item] })
    }
    return groups
  }, [entries])

  const columnCount = 5

  const renderDateLabel = (date: string) => (
    <span className="inline-flex items-center gap-2">
      <span className="font-semibold text-foreground">{formatDayDate(date)}</span>
      {(date === todayIso || date === yesterdayIso) && (
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] leading-none font-bold text-primary">
          {date === todayIso ? "Today" : "Yesterday"}
        </span>
      )}
    </span>
  )

  const renderRow = (row: DailySalesEntry, idx: number) => (
    <tr
      key={row.id}
      onClick={() => handleOpenView(row)}
      className={`cursor-pointer transition-colors hover:bg-muted/40 ${
        idx % 2 === 1 ? "bg-muted/50" : ""
      }`}
    >
      <td className="py-2 pr-4 pl-10 font-normal text-foreground">
        {brandName(row.brand)}
      </td>
      <td className="py-2 px-4 font-normal text-foreground">
        {row.gmv}
      </td>
      <td className="py-2 px-4 font-normal text-foreground">
        {row.adsGmv} / {row.adsExpense} ({row.roas})
      </td>
      <td className="py-2 px-4 font-normal text-foreground">
        <UpdatedByCell by={row.updatedBy} at={row.updatedAt} />
      </td>
      <td className="py-2 px-4 text-left">
        <div className="flex items-center justify-start gap-1.5">
          {/* View Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              handleOpenView(row)
            }}
            title="View Details"
            className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
          >
            <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
          </button>
        </div>
      </td>
    </tr>
  )

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Top Header Section */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
              Daily Sales
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update history of daily entries submitted by each brand
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-3">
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

            {/* Clear filters — always shown, disabled until something is filtered */}
            <ClearFilterButton active={hasActiveFilters} onClick={handleClearFilters} />

            {/* Add Yesterday's Entry Button — temporarily hidden, not removed
            <button
              type="button"
              onClick={handleOpenAdd}
              className="group/icon flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
            >
              <Plus className="size-3.5 stroke-[2.5] transition-transform duration-200 group-hover/icon:rotate-90" />
              <span>Add Yesterday's Entry</span>
            </button>
            */}
          </div>
        </div>

        {/* Brand Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {brandFilterOptions.map((b) => (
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

      {/* Grouped Daily Sales Table */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[860px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                {/* pl-10 matches the Brand cells below — indented under each
                date header so a row reads as belonging to the date above it. */}
                <th className="py-2.5 pr-4 pl-10 w-[20%]">Brand</th>
                <th className="py-2.5 px-4 w-[20%]">GMV</th>
                <th className="py-2.5 px-4 w-[28%]">Ads GMV / Expense</th>
                <th className="py-2.5 px-4 w-[20%]">Updated By</th>
                <th className="py-2.5 px-4 w-[12%] text-left">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-border/50 text-[12.5px] transition-opacity ${isPlaceholderData ? "opacity-60" : ""}`}>
              {isLoading ? (
                <TableSkeletonRows
                  columns={columnCount}
                  groups={2}
                  groupClassName="border-y border-border/80 bg-muted/40"
                />
              ) : isError ? (
                <TableErrorRow columns={columnCount} error={error} fallback="Failed to load daily sales" onRetry={() => refetch()} />
              ) : groupedEntries.length === 0 ? (
                <TableEmptyRow columns={columnCount} title={emptyStateMessage} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
              ) : (
              groupedEntries.map((group) => (
                <React.Fragment key={group.date}>
                  {/* Date Group Section Header — kept light (muted band, no
                  accent) so it separates days without outweighing the data
                  rows under it. */}
                  <tr className="border-y border-border/80 bg-muted/40 font-extrabold">
                    <td colSpan={columnCount} className="py-2 px-4">
                      <div className="flex items-center justify-between gap-3 font-extrabold text-[12.5px]">
                        {renderDateLabel(group.date)}
                      </div>
                    </td>
                  </tr>

                  {/* Group Rows */}
                  {group.items.map((row, idx) => renderRow(row, idx))}
                </React.Fragment>
              ))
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

      {/* Modal for View Entry */}
      <DailySalesViewModal
        isOpen={modalState.isOpen && modalState.mode === "view"}
        entry={modalState.entry}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Modal for Add / Edit */}
      <DailySalesEntryModal
        isOpen={modalState.isOpen && modalState.mode !== "view"}
        mode={modalState.mode}
        entry={modalState.entry}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveEntry}
      />
    </div>
  )
}
