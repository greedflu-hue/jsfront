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
import { Switch } from "@/shared/ui/switch"
import { formatTimeRange } from "@/shared/lib/format-time-range"
import { formatCurrency } from "@/shared/lib/format-currency"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import { Pagination } from "@/shared/ui/pagination"
import { usePagination } from "@/shared/lib/use-pagination"
import { fetchOfficialLiveSessions, type OfficialLiveSession } from "@/shared/api/official-live"
import { BrandMonthSection, MonthPager, useBrandGroups } from "@/widgets/brand-month-section"
import { currentMonth, monthBounds, monthForRange, wholeMonthOf } from "@/shared/lib/month"
import { formatMonthYear } from "@/shared/lib/iso-date"
import type { LiveSession } from "../model/types"
import { DeleteSessionModal } from "./delete-session-modal"
import { FillLiveResultsModal } from "./fill-live-results-modal"
import { LiveSessionModal } from "./live-session-modal"
import { LiveSessionViewModal } from "@/widgets/live-session-view"
import { LiveFiltersPopover, type LiveFiltersState } from "./live-filters-popover"
import { toLiveSession, toLiveSessionView } from "../model/to-live-session"
import { LiveDashboard } from "@/widgets/live-dashboard"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { TableErrorRow } from "@/shared/ui/error-state"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { isOnAir, splitTimeRange, useNow } from "@/shared/lib/on-air"
import { OnAirBadge } from "@/shared/ui/on-air-badge"
import { FadeIn } from "@/shared/ui/fade-in"
import { useBrandName } from "@/shared/model/brands"

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

type PageView = "table" | "dashboard"
const VIEW_OPTIONS: { value: PageView; label: string }[] = [
  { value: "table", label: "Table" },
  { value: "dashboard", label: "Dashboard" },
]

// View-only for now (requirement 2026-10-01): the Actions column shows
// just View. Flip to true to bring the edit/duplicate/delete buttons back —
// their handlers and modals are all still wired.
const CAN_EDIT = false

const DEFAULT_FILTERS: LiveFiltersState = { status: "All", platform: "All" }

// A short badge label for brands whose name is already >3 letters — no
// live "abbreviation" field exists on the brand model, so this is just a
// display nicety with a sane fallback for any brand not listed here.
const BRAND_BADGE_ABBR: Record<string, string> = {
  Dinto: "DTO",
  Laka: "LKA",
  Shugar: "SGR",
}
function brandBadgeLabel(brand: string): string {
  return BRAND_BADGE_ABBR[brand] ?? brand.slice(0, 3).toUpperCase()
}

// Per-brand accent color, picked freely (not tied to any brand identity) —
// just needs to be stable across re-renders, so it's a deterministic pick
// from a fixed palette rather than re-randomized on every render.
// Opacity-based tint (not a fixed -50 swatch) so every hue comes out
// equally faint regardless of how saturated that color family's own "50"
// shade happens to be — a flat, full-width -50 fill read as too strong
// once it's the background of an entire row.
const BRAND_THEMES = [
  { bg: "bg-violet-500/5 dark:bg-violet-500/10", bar: "border-violet-500", badge: "bg-violet-500" },
  { bg: "bg-emerald-500/5 dark:bg-emerald-500/10", bar: "border-emerald-500", badge: "bg-emerald-500" },
  { bg: "bg-teal-500/5 dark:bg-teal-500/10", bar: "border-teal-500", badge: "bg-teal-500" },
  { bg: "bg-amber-500/5 dark:bg-amber-500/10", bar: "border-amber-500", badge: "bg-amber-500" },
  { bg: "bg-pink-500/5 dark:bg-pink-500/10", bar: "border-pink-500", badge: "bg-pink-500" },
  { bg: "bg-blue-500/5 dark:bg-blue-500/10", bar: "border-blue-500", badge: "bg-blue-500" },
  { bg: "bg-yellow-500/5 dark:bg-yellow-500/10", bar: "border-yellow-500", badge: "bg-yellow-500" },
  { bg: "bg-cyan-500/5 dark:bg-cyan-500/10", bar: "border-cyan-500", badge: "bg-cyan-500" },
]
function brandTheme(brand: string) {
  let hash = 0
  for (let i = 0; i < brand.length; i++) hash = (hash * 31 + brand.charCodeAt(i)) | 0
  return BRAND_THEMES[Math.abs(hash) % BRAND_THEMES.length]
}

// Dot + colored label instead of a solid pill — status stays legible at a
// glance without competing visually with the group header's own colors.
const STATUS_PILL: Record<string, string> = {
  Scheduled: "bg-blue-600",
  Completed: "bg-emerald-600",
  Cancelled: "bg-muted-foreground",
}

function totalsOf(sessions: LiveSession[]) {
  return {
    sessions: sessions.length,
    completed: sessions.filter((s) => s.status === "Completed").length,
    revenue: sessions.reduce((sum, s) => sum + (s.rawRevenue ?? 0), 0),
  }
}

const formatCount = (v: number) => v.toLocaleString()

export function OfficialLivePage() {
  const brandName = useBrandName()
  const now = useNow()
  const [view, setView] = React.useState<PageView>("table")

  // Debounced so the Status/Platform controls themselves still react
  // instantly, and only the fetch they drive waits ~0.5s after the last
  // change.
  const [filters, setFilters] = React.useState<LiveFiltersState>(DEFAULT_FILTERS)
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

  // "All / Upcoming" — Upcoming is the plan ahead: Scheduled sessions from
  // today on, no end bound (deliberately not "Next Month", which on the
  // 15th would hide the rest of this month's plans). Its own state rather
  // than writing into dateRange/status: an open-ended range would show in
  // the date picker as just today's date. Picking a date range or a status
  // by hand switches it back off, so the two never disagree.
  const [upcomingOnly, setUpcomingOnly] = React.useState(false)
  const todayIso = toIsoDate(new Date())
  const handleToggleUpcoming = (checked: boolean) => {
    setUpcomingOnly(checked)
    if (checked) {
      setDateRange({ startDate: "", endDate: "" })
      setFilters((prev) => ({ ...prev, status: "All" }))
    } else {
      // Back to the month view, not an empty "all time" range.
      setDateRange(defaultRange)
    }
  }
  const handleDateRangeChange = (range: DateRangeFilterValue) => {
    setDateRange(range)
    if (range.startDate) setUpcomingOnly(false)
  }
  const handleFiltersChange = (next: LiveFiltersState) => {
    setFilters(next)
    if (next.status !== "All") setUpcomingOnly(false)
  }

  // platform/startDate/endDate are real server-side filters — GET
  // /official-live takes them directly. Status has no backend param, so it
  // stays a client-side filter below (see filteredSessions). No brand
  // param at all — the table itself is grouped by brand now, so a
  // separate brand filter would just duplicate that.
  const queryParams = {
    platform: debouncedFilters.platform !== "All" ? debouncedFilters.platform.toLowerCase() : undefined,
    // Upcoming sends no date params: GET /official-live treats a lone
    // startDate as that single day, not "from then on" — so the
    // from-today cut happens client-side in filteredSessions instead.
    startDate: upcomingOnly ? undefined : debouncedDateRange.startDate || undefined,
    endDate: upcomingOnly ? undefined : debouncedDateRange.endDate || undefined,
  }

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["official-live", queryParams],
    queryFn: () => fetchOfficialLiveSessions(queryParams),
    // A new filter keeps the current groups on screen (dimmed) until the
    // filtered ones land, instead of flashing back to skeleton rows.
    placeholderData: keepPreviousData,
  })

  // Compare side: same endpoint/platform, the compare range's dates. Off
  // under Upcoming — that's an open-ended "from today", not a range with
  // a previous period of its own.
  const { compare, setCompare, compareRange: resolvedCompareRange } = useDateCompare(debouncedDateRange)
  const compareRange = upcomingOnly ? null : resolvedCompareRange
  const compareParams = compareRange ? { platform: queryParams.platform, ...compareRange } : null
  const { data: compareData, isFetching: isCompareFetching } = useQuery({
    queryKey: ["official-live", compareParams],
    queryFn: () => fetchOfficialLiveSessions(compareParams!),
    enabled: compareParams !== null,
  })

  const [sessions, setSessions] = React.useState<LiveSession[]>([])
  React.useEffect(() => {
    if (data) setSessions(data.map(toLiveSession))
  }, [data])

  // Modal States
  const [isAddEditOpen, setIsAddEditOpen] = React.useState<boolean>(false)
  const [modalMode, setModalMode] = React.useState<"add" | "edit" | "duplicate">("add")
  const [activeSession, setActiveSession] = React.useState<LiveSession | null>(null)

  const [isPerfModalOpen, setIsPerfModalOpen] = React.useState<boolean>(false)
  const [perfSession, setPerfSession] = React.useState<LiveSession | null>(null)

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null)

  // Read-only view — what View and a row click open. The fill-results form
  // (perfSession) is only reachable from the Performance button.
  const [viewSession, setViewSession] = React.useState<LiveSession | null>(null)
  const closeView = React.useCallback(() => setViewSession(null), [])

  // brand/platform/date are now server-side filters (see queryParams
  // above) — status has no backend param, so it's still filtered here.
  const filteredSessions = React.useMemo(() => {
    if (upcomingOnly) {
      // fullDate comes from entryDate (the real booked date), not
      // startedAt — a Scheduled row with no time filled in yet still has
      // its correct date and belongs here, see to-live-session.ts.
      return sessions.filter((s) => s.status === "Scheduled" && (s.fullDate ?? "") >= todayIso)
    }
    return sessions.filter(
      (s) => debouncedFilters.status === "All" || s.status === debouncedFilters.status
    )
  }, [sessions, debouncedFilters.status, upcomingOnly, todayIso])

  // Same status filter on the compare range's sessions, totalled overall
  // (summary bar) and per brand (group header diffs).
  const compareSessions = React.useMemo(
    () =>
      compareData && compareRange
        ? compareData
            .map(toLiveSession)
            .filter((s) => debouncedFilters.status === "All" || s.status === debouncedFilters.status)
        : null,
    [compareData, compareRange, debouncedFilters.status]
  )
  const totals = React.useMemo(() => totalsOf(filteredSessions), [filteredSessions])
  const compareTotals = React.useMemo(() => (compareSessions ? totalsOf(compareSessions) : null), [compareSessions])
  const compareRevenueByBrand = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const s of compareSessions ?? []) map.set(s.brand, (map.get(s.brand) ?? 0) + (s.rawRevenue ?? 0))
    return map
  }, [compareSessions])

  // Newest-first — most recently aired/logged session on top, with a
  // stale scheduled row (never flipped to Completed/Cancelled) sinking
  // to the bottom instead of leading the table just for being oldest.
  // Upcoming flips it to soonest-first: the next live to prepare for leads.
  const sortedSessions = React.useMemo(
    () =>
      [...filteredSessions].sort((a, b) =>
        upcomingOnly
          ? (a.fullDate ?? "").localeCompare(b.fullDate ?? "")
          : (b.fullDate ?? "").localeCompare(a.fullDate ?? "")
      ),
    [filteredSessions, upcomingOnly]
  )

  // Grouped by brand — over every matching session, not just one page's
  // worth: a brand's "N sessions" / "X/Y Completed" summary needs its full
  // count, and splitting one brand's rows across pages would repeat (or
  // truncate) its group header. Order follows first appearance in the
  // already newest-first sortedSessions, so groups land in a stable,
  // recency-driven order rather than alphabetical.
  const brandGroups = React.useMemo(() => {
    const byBrand = new Map<string, LiveSession[]>()
    for (const s of sortedSessions) {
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
  }, [sortedSessions])

  const {
    page,
    pageSize,
    paginatedItems: groupList,
    setPage,
    setPageSize,
  } = usePagination(brandGroups)

  // Which brand groups are expanded — collapsed by default (an empty
  // set). A brand can easily run to 100+ sessions (see RDL below), so
  // opening every group by default would dump hundreds of rows onto the
  // page at once; starting collapsed keeps the initial view to one
  // summary row per brand, and lets whoever's looking open just the
  // brand(s) they actually came here for.
  const groupToggle = useBrandGroups()

  // Whether the empty state below is because of an active filter/search
  // choice, or because there's simply nothing to show yet — the message
  // shouldn't blame a filter the user never touched.
  const hasActiveFilters =
    upcomingOnly ||
    debouncedFilters.status !== "All" ||
    debouncedFilters.platform !== "All" ||
    !isDefaultRange
  // A whole month picked by the pager (and nothing else narrowing it) is
  // just an empty month — say so, rather than blaming "the filters".
  const emptyMonth =
    !upcomingOnly && debouncedFilters.status === "All" && debouncedFilters.platform === "All"
      ? wholeMonthOf(debouncedDateRange)
      : null
  const emptyMessage = emptyMonth
    ? `No Live Sessions in ${formatMonthYear(`${emptyMonth}-01`)}`
    : hasActiveFilters
      ? "No Live Sessions Match the Selected Filters"
      : "No Live Sessions Yet"

  const handleClearFilters = () => {
    setUpcomingOnly(false)
    setFilters(DEFAULT_FILTERS)
    setDateRange(defaultRange)
    setCompare(COMPARE_OFF)
  }

  // Actions
  const handleOpenEdit = (s: LiveSession) => {
    setModalMode("edit")
    setActiveSession(s)
    setIsAddEditOpen(true)
  }

  const handleOpenPerf = (s: LiveSession) => {
    setPerfSession(s)
    setIsPerfModalOpen(true)
  }

  const handleDuplicate = (s: LiveSession) => {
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

  const handleSaveSession = (saved: LiveSession) => {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === saved.id)
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? saved : s))
      }
      return [saved, ...prev]
    })
  }

  // Expanded brand groups fetch their own month (BrandMonthSection) — the
  // same status/Upcoming cut as the summary rows, applied to that month.
  // Upcoming runs from today with no end, so its month is this one. Not
  // debounced: ‹ › should flip the month bar right away; only the summary
  // rows' page-wide fetch waits on the debounce.
  const monthRange = upcomingOnly ? { startDate: todayIso, endDate: "" } : dateRange
  // The month the pager and every expanded brand show — follows the date
  // filter (see monthForRange).
  const pagerMonth = monthForRange(monthRange)
  const selectMonthSessions = React.useCallback(
    (raw: OfficialLiveSession[]) =>
      raw
        .map(toLiveSession)
        .filter((s) =>
          upcomingOnly
            ? s.status === "Scheduled" && (s.fullDate ?? "") >= todayIso
            : debouncedFilters.status === "All" || s.status === debouncedFilters.status
        )
        .sort((a, b) =>
          upcomingOnly
            ? (a.fullDate ?? "").localeCompare(b.fullDate ?? "")
            : (b.fullDate ?? "").localeCompare(a.fullDate ?? "")
        ),
    [upcomingOnly, todayIso, debouncedFilters.status]
  )

  // One session row inside an expanded brand group (see BrandMonthSection
  // below, which pages those a month at a time).
  const renderSessionRow = (row: LiveSession, idx: number) => {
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
          {row.platform}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.campaign}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {formatTimeRange(row.time)}
        </td>
        <td className="py-2.5 px-4 font-normal text-foreground">
          {row.mc}
        </td>
        <td className="py-2.5 px-4 whitespace-nowrap">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] leading-none font-bold text-white shadow-xs ${STATUS_PILL[row.status] ?? "bg-muted-foreground"}`}
          >
            {row.status}
          </span>
          {onAir && <OnAirBadge className="ml-1.5 align-middle" />}
        </td>
        <td
          className={`py-2.5 px-4 font-normal ${
            isScheduled ? "text-muted-foreground" : "text-foreground"
          }`}
        >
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
                    {/* Edit Button */}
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

                    {/* Performance / Stats */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenPerf(row)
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
            Official Live
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Schedule & results by brand
          </p>
          <div className="mt-3">
            <ViewToggle value={view} onChange={setView} options={VIEW_OPTIONS} />
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {view === "table" && (
            <>
              {/* All / Upcoming */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className={upcomingOnly ? "text-muted-foreground" : "text-foreground"}>All</span>
                <Switch checked={upcomingOnly} onCheckedChange={handleToggleUpcoming} />
                <span className={upcomingOnly ? "text-foreground" : "text-muted-foreground"}>
                  Upcoming
                </span>
              </div>

              {/* Status / Platform Filters */}
              <LiveFiltersPopover filters={filters} onChange={handleFiltersChange} />

              {/* Date Range Filter */}
              <DateRangeCompareFilter
                dateRange={dateRange}
                onDateRangeChange={handleDateRangeChange}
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

      {/* Live Sessions Table */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        {/* Month pager — always shown, even when the month has no sessions
        (see MonthPager). ‹ › move the date filter to that whole month. */}
        <div className="flex items-center border-b border-border/80 px-4 py-2.5">
          <MonthPager month={pagerMonth} onMonthChange={(m) => handleDateRangeChange(monthBounds(m))} />
        </div>
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          {/* table-fixed + explicit column widths — with the default
          auto layout, the browser sizes columns from whatever cell
          content is currently rendered, so expanding/collapsing a brand
          group (which adds/removes Date/Platform/.../Actions content)
          reflowed every column width, making the header visibly shift. */}
          <table className="w-full min-w-[1050px] table-fixed text-left text-xs">
            {/* Table Header */}
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <th className="py-2.5 pl-7 pr-4 font-semibold w-[16%]">Brand</th>
                <th className="py-2.5 px-4 font-semibold w-[7%]">Date</th>
                <th className="py-2.5 px-4 font-semibold w-[8%]">Platform</th>
                <th className="py-2.5 px-4 font-semibold w-[12%]">Campaign</th>
                <th className="py-2.5 px-4 font-semibold w-[11%]">Time</th>
                <th className="py-2.5 px-4 font-semibold w-[7%]">MC</th>
                <th className="py-2.5 px-4 font-semibold w-[9%]">Status</th>
                <th className="py-2.5 px-4 font-semibold w-[9%]">Revenue</th>
                <th className="py-2.5 px-4 font-semibold w-[10%]">Updated By</th>
                <th className="py-2.5 px-4 font-semibold w-[11%]">Actions</th>
              </tr>
            </thead>

            <tbody className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
              {isLoading ? (
                <TableSkeletonRows columns={10} groups={3} rows={2} />
              ) : isError ? (
                <TableErrorRow columns={10} error={error} fallback="Failed to load official live sessions" onRetry={() => refetch()} />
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
                          queryKey="official-live"
                          fetchSessions={fetchOfficialLiveSessions}
                          brand={group.brand}
                          platform={queryParams.platform}
                          month={pagerMonth}
                          range={monthRange}
                          select={selectMonthSessions}
                          renderRow={renderSessionRow}
                          columns={10}
                        />
                      )}
                    </React.Fragment>
                  )
                })
              ) : (
                <TableEmptyRow columns={10} title={emptyMessage} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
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
      <LiveSessionModal
        isOpen={isAddEditOpen}
        mode={modalMode}
        session={activeSession}
        existingSessions={sessions}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveSession}
      />

      <FillLiveResultsModal
        isOpen={isPerfModalOpen}
        session={perfSession}
        onClose={() => setIsPerfModalOpen(false)}
        onSave={handleSaveSession}
      />

      <LiveSessionViewModal session={viewSession && toLiveSessionView(viewSession)} onClose={closeView} />

      <DeleteSessionModal
        isOpen={deleteTargetId !== null}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
