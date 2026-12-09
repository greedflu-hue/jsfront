import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import {
  Pencil,
  BarChart2,
  Copy,
  Trash2,
  Eye,
  ChevronRight,
} from "lucide-react"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { DateRangeCompareFilter } from "@/shared/ui/date-range-compare-filter"
import { CompareSummaryBar, DiffBadge } from "@/shared/ui/compare-summary-bar"
import { useDateCompare } from "@/shared/lib/use-date-compare"
import { COMPARE_OFF } from "@/shared/lib/date-compare"
import { formatBahtCompact } from "@/shared/lib/format-baht"
import { ViewToggle } from "@/shared/ui/view-toggle"
import { formatTimeRange } from "@/shared/lib/format-time-range"
import { formatCurrency } from "@/shared/lib/format-currency"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import { brandTheme, brandBadgeLabel } from "@/shared/lib/brand-theme"
import { StatusPill } from "@/shared/ui/status-pill"
import { Pagination } from "@/shared/ui/pagination"
import { usePagination } from "@/shared/lib/use-pagination"
import { fetchAffiliateLiveSessions, type AffiliateLiveSession } from "@/shared/api/affiliate-live"
import { BrandMonthSection, MonthPager, useBrandGroups } from "@/widgets/brand-month-section"
import { currentMonth, monthBounds, monthForRange, wholeMonthOf } from "@/shared/lib/month"
import { formatMonthYear } from "@/shared/lib/iso-date"
import type { AffiliateSession, AffiliateType } from "../model/types"
import { toAffiliateSession, toAffiliateSessionView } from "../model/to-affiliate-session"
import { AffiliateSessionModal } from "./affiliate-session-modal"
import { AffiliateResultsModal } from "./affiliate-results-modal"
import { DeleteAffiliateModal } from "./delete-affiliate-modal"
import { AffiliateFiltersPopover, type AffiliateFiltersState } from "./affiliate-filters-popover"
import { LiveDashboard } from "@/widgets/live-dashboard"
import { LiveSessionViewModal } from "@/widgets/live-session-view"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { TableErrorRow } from "@/shared/ui/error-state"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { isOnAir, splitTimeRange, useNow } from "@/shared/lib/on-air"
import { OnAirBadge } from "@/shared/ui/on-air-badge"
import { SlidingIndicator, useSlidingIndicator } from "@/shared/ui/sliding-indicator"
import { FadeIn } from "@/shared/ui/fade-in"
import { useBrandName } from "@/shared/model/brands"

type PageView = "table" | "dashboard"
const VIEW_OPTIONS: { value: PageView; label: string }[] = [
  { value: "table", label: "Table" },
  { value: "dashboard", label: "Dashboard" },
]

// View-only for now (requirement 2026-10-01): the Actions column shows
// just View. Flip to true to bring the edit/duplicate/delete buttons back —
// their handlers and modals are all still wired.
const CAN_EDIT = false

const DEFAULT_FILTERS: AffiliateFiltersState = { status: "All", platform: "All" }
const TYPE_TABS: Array<{ id: "All" | AffiliateType; label: string }> = [
  { id: "All", label: "All" },
  { id: "Paid", label: "Paid" },
  { id: "Unpaid", label: "Unpaid" },
]

function totalsOf(sessions: AffiliateSession[]) {
  return {
    sessions: sessions.length,
    completed: sessions.filter((s) => s.status === "Completed").length,
    revenue: sessions.reduce((sum, s) => sum + (s.rawRevenue ?? 0), 0),
  }
}

const formatCount = (v: number) => v.toLocaleString()

export function AffiliateLivePage() {
  const brandName = useBrandName()
  const now = useNow()
  const [view, setView] = React.useState<PageView>("table")

  const [selectedType, setSelectedType] = React.useState<"All" | AffiliateType>("All")
  const typeTabsRef = React.useRef<HTMLDivElement>(null)
  const typeIndicator = useSlidingIndicator(typeTabsRef, '[data-active="true"]', [selectedType, view])
  const [filters, setFilters] = React.useState<AffiliateFiltersState>(DEFAULT_FILTERS)
  // Debounced so the Status/Platform Select controls themselves still react
  // instantly, and only the fetch platform drives waits ~0.5s after the
  // last change — same as Official Live.
  const debouncedFilters = useDebouncedValue(filters, 500)
  // Starts on (and Clear Filter returns to) the current month, so the
  // brand summary rows always cover the same period the month pager and
  // the expanded rows show — an empty "all time" default made the pager's
  // "Oct 2026" sit over all-time totals. Debounced so picking both bounds
  // in quick succession doesn't fire two fetches.
  const defaultRange = React.useMemo(() => monthBounds(currentMonth()), [])
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>(defaultRange)
  const isDefaultRange =
    dateRange.startDate === defaultRange.startDate && dateRange.endDate === defaultRange.endDate
  const debouncedDateRange = useDebouncedValue(dateRange, 500)

  // platform/startDate/endDate are real server-side filters — GET
  // /affiliate-live takes them directly. Type (Paid/Unpaid) and status
  // have no backend param, so they stay client-side filters below (see
  // filteredSessions). No brand param — the table itself is grouped by
  // brand now, so a separate brand filter would just duplicate that.
  const queryParams = {
    platform: debouncedFilters.platform !== "All" ? debouncedFilters.platform.toLowerCase() : undefined,
    startDate: debouncedDateRange.startDate || undefined,
    endDate: debouncedDateRange.endDate || undefined,
  }

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["affiliate-live", queryParams],
    queryFn: () => fetchAffiliateLiveSessions(queryParams),
    // A new filter keeps the current groups on screen (dimmed) until the
    // filtered ones land, instead of flashing back to skeleton rows.
    placeholderData: keepPreviousData,
  })

  // Compare side: same endpoint/platform, the compare range's dates.
  const { compare, setCompare, compareRange } = useDateCompare(debouncedDateRange)
  const compareParams = compareRange ? { platform: queryParams.platform, ...compareRange } : null
  const { data: compareData, isFetching: isCompareFetching } = useQuery({
    queryKey: ["affiliate-live", compareParams],
    queryFn: () => fetchAffiliateLiveSessions(compareParams!),
    enabled: compareParams !== null,
  })

  const [sessions, setSessions] = React.useState<AffiliateSession[]>([])
  React.useEffect(() => {
    if (data) setSessions(data.map(toAffiliateSession))
  }, [data])

  // Modal States
  const [isAddEditOpen, setIsAddEditOpen] = React.useState<boolean>(false)
  const [modalMode, setModalMode] = React.useState<"add" | "edit" | "duplicate">("add")
  const [activeSession, setActiveSession] = React.useState<AffiliateSession | null>(null)

  // Read-only view — what View and a row click open. The fill-results form
  // (resultsSession) is only reachable from the Performance button.
  const [viewSession, setViewSession] = React.useState<AffiliateSession | null>(null)
  const closeView = React.useCallback(() => setViewSession(null), [])

  const [isResultsOpen, setIsResultsOpen] = React.useState<boolean>(false)
  const [resultsSession, setResultsSession] = React.useState<AffiliateSession | null>(null)

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null)

  // brand/platform/date are now server-side filters (see queryParams
  // above) — type and status have no backend param, so they're still
  // filtered here, newest date first.
  const matchesClientFilters = React.useCallback(
    (s: AffiliateSession) =>
      (selectedType === "All" || s.type === selectedType) &&
      (debouncedFilters.status === "All" || s.status === debouncedFilters.status),
    [selectedType, debouncedFilters.status]
  )
  const filteredSessions = React.useMemo(() => {
    return sessions
      .filter(matchesClientFilters)
      .sort((a, b) => (b.fullDate ?? "").localeCompare(a.fullDate ?? ""))
  }, [sessions, matchesClientFilters])

  // Same type/status filters on the compare range's sessions, totalled
  // overall (summary bar) and per brand (group header diffs).
  const compareSessions = React.useMemo(
    () => (compareData ? compareData.map(toAffiliateSession).filter(matchesClientFilters) : null),
    [compareData, matchesClientFilters]
  )
  const totals = React.useMemo(() => totalsOf(filteredSessions), [filteredSessions])
  const compareTotals = React.useMemo(() => (compareSessions ? totalsOf(compareSessions) : null), [compareSessions])
  const compareRevenueByBrand = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const s of compareSessions ?? []) map.set(s.brand, (map.get(s.brand) ?? 0) + (s.rawRevenue ?? 0))
    return map
  }, [compareSessions])

  // Grouped by brand — over every matching session, not just one page's
  // worth: a brand's "N sessions" / "X/Y Completed" summary needs its full
  // count, and splitting one brand's rows across pages would repeat (or
  // truncate) its group header. Order follows first appearance in the
  // already newest-first filteredSessions.
  const brandGroups = React.useMemo(() => {
    const byBrand = new Map<string, AffiliateSession[]>()
    for (const s of filteredSessions) {
      const list = byBrand.get(s.brand) ?? []
      list.push(s)
      byBrand.set(s.brand, list)
    }
    return Array.from(byBrand.entries()).map(([brand, items]) => ({
      brand,
      sessions: items,
      completedCount: items.filter((s) => s.status === "Completed").length,
      totalRevenue: items.reduce((sum, s) => sum + (s.rawRevenue ?? 0), 0),
    }))
  }, [filteredSessions])

  const {
    page,
    pageSize,
    paginatedItems: groupList,
    setPage,
    setPageSize,
  } = usePagination(brandGroups)

  // Which brand groups are expanded — collapsed by default (an empty
  // set); see Official Live's identical pattern for why (a brand can
  // easily run to 100+ sessions).
  const groupToggle = useBrandGroups()

  // Whether the empty state below is because of an active filter/search
  // choice, or because there's simply nothing to show yet — the message
  // shouldn't blame a filter the user never touched.
  const hasActiveFilters =
    selectedType !== "All" ||
    debouncedFilters.status !== "All" ||
    debouncedFilters.platform !== "All" ||
    !isDefaultRange
  // A whole month picked by the pager (and nothing else narrowing it) is
  // just an empty month — say so, rather than blaming "the filters".
  const emptyMonth =
    selectedType === "All" && debouncedFilters.status === "All" && debouncedFilters.platform === "All"
      ? wholeMonthOf(debouncedDateRange)
      : null
  const emptyStateMessage = emptyMonth
    ? `No Affiliate Lives in ${formatMonthYear(`${emptyMonth}-01`)}`
    : hasActiveFilters
      ? "No Affiliate Lives Match the Selected Filters"
      : "No Affiliate Live Sessions Yet"

  const handleClearFilters = () => {
    setSelectedType("All")
    setFilters(DEFAULT_FILTERS)
    setDateRange(defaultRange)
    setCompare(COMPARE_OFF)
  }

  // Actions
  const handleOpenEdit = (s: AffiliateSession) => {
    setModalMode("edit")
    setActiveSession(s)
    setIsAddEditOpen(true)
  }

  const handleOpenResults = (s: AffiliateSession) => {
    setResultsSession(s)
    setIsResultsOpen(true)
  }

  const handleDuplicate = (s: AffiliateSession) => {
    setModalMode("duplicate")
    setActiveSession(s)
    setIsAddEditOpen(true)
  }

  const handleDelete = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id))
  }

  const handleConfirmDelete = () => {
    if (deleteTargetId) handleDelete(deleteTargetId)
    setDeleteTargetId(null)
  }

  const handleSaveSession = (saved: AffiliateSession) => {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === saved.id)
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? saved : s))
      }
      return [saved, ...prev]
    })
  }

  // Expanded brand groups fetch their own month (BrandMonthSection) — the
  // same type/status filters as the summary rows, applied to that month.
  // The month the pager and every expanded brand show — follows the date
  // filter (see monthForRange).
  const pagerMonth = monthForRange(dateRange)
  const selectMonthSessions = React.useCallback(
    (raw: AffiliateLiveSession[]) =>
      raw
        .map(toAffiliateSession)
        .filter(matchesClientFilters)
        .sort((a, b) => (b.fullDate ?? "").localeCompare(a.fullDate ?? "")),
    [matchesClientFilters]
  )

  // One session row inside an expanded brand group.
  const renderSessionRow = (row: AffiliateSession, idx: number) => {
    const isScheduled = row.status === "Scheduled"
    const isCancelled = row.status === "Cancelled"
    const onAir = isScheduled && isOnAir(row.fullDate, ...splitTimeRange(row.time), now)

    return (
      <tr
        key={row.id}
        onClick={() => setViewSession(row)}
        className={`cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/30 ${
          isCancelled ? "opacity-50" : idx % 2 === 1 ? "bg-muted/50" : ""
        }`}
      >
        <td className="py-2.5 px-4" />
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.date}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.creator}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.platform}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.campaign}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {formatTimeRange(row.time)}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.type}
        </td>
        <td className="py-2.5 px-4 whitespace-nowrap">
          <StatusPill status={row.status} />
          {onAir && <OnAirBadge className="ml-1.5 align-middle" />}
        </td>
        <td className="py-2.5 px-4 font-normal text-muted-foreground">
          {row.revenue}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          <UpdatedByCell by={row.lastUpdatedBy} at={row.lastUpdatedAt} />
        </td>
        <td className="py-2.5 px-4 font-normal">
          <div className="flex items-center gap-1.5">
            {CAN_EDIT ? (
              <>
                {isScheduled ? (
                  <>
                    {/* Edit */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenEdit(row)
                      }}
                      title="Edit Schedule"
                      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>

                    {/* Performance / Fill Results */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenResults(row)
                      }}
                      title="View Performance"
                      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      <BarChart2 className="size-3.5" />
                    </button>

                    {/* Duplicate */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDuplicate(row)
                      }}
                      title="Duplicate Session"
                      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      <Copy className="size-3.5" />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteTargetId(row.id)
                      }}
                      title="Delete Session"
                      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    {/* View Details */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setViewSession(row)
                      }}
                      title="View Live Results"
                      className="group/icon flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                    </button>

                    {/* Duplicate — temporarily hidden, not removed
                    <button
                      type="button"
                      onClick={() => handleDuplicate(row)}
                      title="Duplicate Schedule"
                      className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    */}
                  </>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setViewSession(row)
                }}
                title="View Details"
                className="group/icon flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
              >
                <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
              </button>
            )}
          </div>
        </td>
      </tr>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Affiliate Live
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Paid & Unpaid creator lives by Brand
          </p>
          <div className="mt-3">
            <ViewToggle value={view} onChange={setView} options={VIEW_OPTIONS} />
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {view === "table" && (
            <>
              {/* Paid / Unpaid Type Toggle */}
              <div ref={typeTabsRef} className="relative flex h-9 items-center gap-1 rounded-lg border border-border/60 bg-muted/25 p-1">
                <SlidingIndicator box={typeIndicator} className="rounded-md bg-primary shadow-xs shadow-primary/25" />
                {TYPE_TABS.map((tab) => {
                  const isActive = selectedType === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-active={isActive}
                      onClick={() => setSelectedType(tab.id)}
                      className={`relative z-10 flex h-full cursor-pointer items-center rounded-md px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
                        isActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              {/* Status Filter */}
              <AffiliateFiltersPopover filters={filters} onChange={setFilters} />

              {/* Date Range Filter */}
              <DateRangeCompareFilter
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                compare={compare}
                onCompareChange={setCompare}
              />

              {/* Clear filters — always shown, disabled until something is filtered */}
              <ClearFilterButton active={hasActiveFilters} onClick={handleClearFilters} />
            </>
          )}
        </div>
      </div>

      {view === "dashboard" ? (
        <FadeIn key="dashboard" className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
          <LiveDashboard sessions={sessions} isLoading={isLoading} />
        </FadeIn>
      ) : (
      <FadeIn key="table" className="flex flex-col gap-6">
      {compareRange && (
        <CompareSummaryBar
          range={debouncedDateRange}
          compareRange={compareRange}
          mode={compare.mode}
          isLoading={isLoading || isCompareFetching}
          metrics={[
            { label: "Sessions", current: totals.sessions, compare: compareTotals?.sessions ?? null, format: formatCount },
            { label: "Completed", current: totals.completed, compare: compareTotals?.completed ?? null, format: formatCount },
            { label: "Revenue", current: totals.revenue, compare: compareTotals?.revenue ?? null, format: formatBahtCompact },
          ]}
        />
      )}

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        {/* Month pager — always shown, even when the month has no sessions
        (see MonthPager). ‹ › move the date filter to that whole month. */}
        <div className="flex items-center border-b border-border/80 px-4 py-2.5">
          <MonthPager month={pagerMonth} onMonthChange={(m) => setDateRange(monthBounds(m))} />
        </div>
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          {/* table-fixed + explicit column widths — see Official Live's
          identical fix: auto layout resizes columns from whatever cell
          content is currently rendered, so expanding/collapsing a brand
          group visibly shifted the header. */}
          <table className="w-full min-w-[1150px] table-fixed text-left text-xs">
            {/* Table Header */}
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <th className="py-2.5 pl-7 pr-4 font-semibold w-[14%]">Brand</th>
                <th className="py-2.5 px-4 font-semibold w-[7%]">Date</th>
                <th className="py-2.5 px-4 font-semibold w-[9%]">Creator</th>
                <th className="py-2.5 px-4 font-semibold w-[8%]">Platform</th>
                <th className="py-2.5 px-4 font-semibold w-[9%]">Campaign</th>
                <th className="py-2.5 px-4 font-semibold w-[9%]">Time</th>
                <th className="py-2.5 px-4 font-semibold w-[6%]">Type</th>
                <th className="py-2.5 px-4 font-semibold w-[8%]">Status</th>
                <th className="py-2.5 px-4 font-semibold w-[8%]">Revenue</th>
                <th className="py-2.5 px-4 font-semibold w-[10%]">Updated By</th>
                {/* Widest of these columns — Scheduled rows pack 4
                icon buttons in here, same as Official Live. */}
                <th className="py-2.5 px-4 font-semibold w-[12%]">Actions</th>
              </tr>
            </thead>

            <tbody className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
              {isLoading ? (
                <TableSkeletonRows columns={11} groups={3} rows={2} />
              ) : isError ? (
                <TableErrorRow columns={11} error={error} fallback="Failed to load affiliate live sessions" onRetry={() => refetch()} />
              ) : groupList.length > 0 ? (
                groupList.map((group) => {
                  const theme = brandTheme(group.brand)
                  const collapsed = !groupToggle.isExpanded(group.brand)

                  return (
                    <React.Fragment key={group.brand}>
                      {/* Brand Group Header */}
                      <tr
                        onClick={() => groupToggle.toggle(group.brand)}
                        className={`cursor-pointer ${theme.bg}`}
                      >
                        <td className={`relative py-2.5 pl-6 pr-4 border-l-4 ${theme.bar}`}>
                          <div className="flex items-center gap-2.5">
                            <ChevronRight
                              className={`size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                collapsed ? "" : "rotate-90"
                              }`}
                            />
                            <span
                              className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold text-white shadow-xs ${theme.badge}`}
                            >
                              {brandBadgeLabel(group.brand)}
                            </span>
                            <div>
                              <div className="font-bold text-foreground">{brandName(group.brand)}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {group.sessions.length} session{group.sessions.length === 1 ? "" : "s"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4 font-bold text-foreground">
                          {group.completedCount}/{group.sessions.length} Completed
                        </td>
                        <td className="py-2.5 px-4 font-bold text-foreground">
                          {group.totalRevenue > 0 ? `฿${formatCurrency(group.totalRevenue)}` : "–"}
                          {compareSessions && !isCompareFetching && (
                            <DiffBadge
                              className="block"
                              current={group.totalRevenue}
                              compare={compareRevenueByBrand.get(group.brand) ?? 0}
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-4" />
                        <td className="py-2.5 px-4" />
                      </tr>

                      {/* Brand's Sessions — one calendar month at a time */}
                      {groupToggle.isMounted(group.brand) && (
                        <BrandMonthSection
                          closing={groupToggle.isClosing(group.brand)}
                          queryKey="affiliate-live"
                          fetchSessions={fetchAffiliateLiveSessions}
                          brand={group.brand}
                          platform={queryParams.platform}
                          month={pagerMonth}
                          range={dateRange}
                          select={selectMonthSessions}
                          renderRow={renderSessionRow}
                          columns={11}
                        />
                      )}
                    </React.Fragment>
                  )
                })
              ) : (
                <TableEmptyRow columns={11} title={emptyStateMessage} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={brandGroups.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
      </FadeIn>
      )}

      {/* Modals */}
      <AffiliateSessionModal
        isOpen={isAddEditOpen}
        mode={modalMode}
        session={activeSession}
        existingSessions={sessions}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveSession}
      />

      <AffiliateResultsModal
        isOpen={isResultsOpen}
        session={resultsSession}
        onClose={() => setIsResultsOpen(false)}
        onSave={handleSaveSession}
      />

      <LiveSessionViewModal session={viewSession && toAffiliateSessionView(viewSession)} onClose={closeView} />

      <DeleteAffiliateModal
        isOpen={deleteTargetId !== null}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
