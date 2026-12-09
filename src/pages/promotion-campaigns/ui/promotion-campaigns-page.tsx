import * as React from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Eye, Pencil, BarChart2, Trash2 } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { DateRangeFilter, type DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { formatCurrency } from "@/shared/lib/format-currency"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { Pagination } from "@/shared/ui/pagination"
import { useServerPagination } from "@/shared/lib/use-server-pagination"
import { useDebouncedValue } from "@/shared/lib/use-debounced-value"
import {
  fetchPromotionCampaigns,
  createPromotionCampaign,
  updatePromotionCampaign,
  deletePromotionCampaign,
  type PromotionCampaignApiModel,
  type PromotionCampaignWritePayload,
} from "@/shared/api/promotion-campaigns"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { computePromotionStatus } from "../model/types"
import type { PromotionCampaign, PromotionPlatform } from "../model/types"
import { PromotionFormModal } from "./promotion-form-modal"
import { PromotionDetailModal } from "./promotion-detail-modal"
import { PromotionResultsModal } from "./promotion-results-modal"
import { DeletePromotionModal } from "./delete-promotion-modal"
import { formatShortDate } from "@/shared/lib/iso-date"
import { RelativeTime } from "@/shared/ui/relative-time"
import { TableErrorRow } from "@/shared/ui/error-state"
import { toast } from "@/shared/ui/toaster"
import { ClearFilterButton } from "@/shared/ui/clear-filter-button"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

function formatDateLabel(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00`)
  const end = new Date(`${endIso}T00:00:00`)
  const fmt = (d: Date, withYear: boolean) => formatShortDate(d, { year: withYear })
  if (startIso === endIso) return fmt(start, true)
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
  return sameMonth
    ? `${start.getDate()} – ${fmt(end, true)}`
    : `${fmt(start, false)} – ${fmt(end, true)}`
}

// "8 Oct 2026, 14:30" — the ISO timestamp the API sends for updatedAt,
// formatted for display once here rather than in every consumer.
function formatUpdatedAt(iso: string): string {
  const d = new Date(iso)
  return `${formatShortDate(d)}, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
}

// API → UI model. orders/totalGmv/totalUsed/totalDiscountAmt (2026-09-16),
// promoType/qty/details (2026-10-07), and remarks/updatedBy/updatedAt
// (2026-10-08) are all real and come straight from the API; updatedBy is
// already resolved to a display name server-side (see
// PromotionCampaignApiModel's comment).
function toPromotionCampaign(dto: PromotionCampaignApiModel): PromotionCampaign {
  const startDate = dto.promoDate ?? ""
  const endDate = dto.promoDateEnd ?? dto.promoDate ?? ""
  return {
    id: dto.id,
    dateLabel: startDate ? formatDateLabel(startDate, endDate) : "—",
    startDate,
    endDate,
    brand: dto.brand,
    campaignName: dto.campaignName,
    platform: (dto.platform as PromotionPlatform | null) ?? "All",
    timeSlot: dto.timeSlot ?? undefined,
    promoType: dto.promoType ?? "",
    minSpend: dto.minSpend ?? undefined,
    maxCap: dto.maxCap ?? undefined,
    qty: dto.qty ?? undefined,
    discountRule: dto.discountDetail ?? undefined,
    internalNotes: dto.details ?? undefined,
    orders: dto.totalOrders ?? undefined,
    totalGmv: dto.totalGmv ?? undefined,
    totalUsed: dto.totalUsed ?? undefined,
    totalDiscountAmt: dto.totalDiscountAmt ?? undefined,
    remarks: dto.remarks ?? undefined,
    updatedBy: dto.updatedBy ?? undefined,
    updatedAt: dto.updatedAt ? formatUpdatedAt(dto.updatedAt) : undefined,
    updatedAtIso: dto.updatedAt ?? undefined,
    status: computePromotionStatus({ startDate, endDate }),
  }
}

// UI model → API write payload. platform "All" means "no specific
// platform" (see create-promotion-campaign.dto.ts's PROMOTION_PLATFORMS
// comment) — sent as undefined, not the literal string "All". Never
// includes results fields — the backend rejects them on create (see
// PromotionCampaignWritePayload's comment); toResultsPayload below is
// the update-only counterpart for those.
function toWritePayload(campaign: PromotionCampaign): PromotionCampaignWritePayload {
  return {
    brand: campaign.brand,
    campaignName: campaign.campaignName,
    platform: campaign.platform !== "All" ? campaign.platform : undefined,
    promoDate: campaign.startDate,
    promoDateEnd: campaign.endDate && campaign.endDate !== campaign.startDate ? campaign.endDate : undefined,
    timeSlot: campaign.timeSlot,
    discountDetail: campaign.discountRule,
    minSpend: campaign.minSpend,
    maxCap: campaign.maxCap,
    promoType: campaign.promoType || undefined,
    qty: campaign.qty,
    details: campaign.internalNotes,
  }
}

// Results — reported once a promo has actually run. Update-only (see
// toWritePayload's comment); merged into an update payload, never a
// create one.
function toResultsPayload(
  campaign: PromotionCampaign
): Pick<PromotionCampaignWritePayload, "totalGmv" | "totalUsed" | "totalDiscountAmt" | "totalOrders" | "remarks"> {
  return {
    totalGmv: campaign.totalGmv,
    totalUsed: campaign.totalUsed,
    totalDiscountAmt: campaign.totalDiscountAmt,
    totalOrders: campaign.orders,
    remarks: campaign.remarks,
  }
}

export function PromotionCampaignsPage() {
  const brandName = useBrandName()
  const queryClient = useQueryClient()
  const [selectedBrand, setSelectedBrand] = React.useState<string>("All")
  const [brandSelectOpened, setBrandSelectOpened] = React.useState(false)
  const brandCodes = useBrandCodes(brandSelectOpened)
  const BRAND_OPTIONS = ["All", ...brandCodes]
  // The select updates instantly; only the query waits for clicks to settle.
  const debouncedBrand = useDebouncedValue(selectedBrand, 500)
  // Empty until the user picks a Start/End date — no date filter applied,
  // every campaign shows.
  const [dateRange, setDateRange] = React.useState<DateRangeFilterValue>({
    startDate: "",
    endDate: "",
  })

  // Paginated server-side; brand and the date range (overlap with each
  // campaign's promoDate…promoDateEnd) are server filters. The Platform /
  // Promo Type / Status filters, Compare and its totals bar, and column
  // sorting are hidden for now — the endpoint has no params for them, and
  // doing them on one page would miss campaigns on the others.
  const filterParams = {
    brand: debouncedBrand !== "All" ? debouncedBrand : undefined,
    startDate: dateRange.startDate || undefined,
    endDate: dateRange.endDate || undefined,
  }
  const { page, pageSize, setPage, setPageSize } = useServerPagination(filterParams)
  const queryParams = { ...filterParams, page, limit: pageSize }
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["promotion-campaigns", queryParams],
    queryFn: () => fetchPromotionCampaigns(queryParams),
    placeholderData: keepPreviousData,
  })
  const paginatedItems = React.useMemo(() => (data?.data ?? []).map(toPromotionCampaign), [data])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["promotion-campaigns"] })
  // The form/delete modals close before these settle, so a failure has
  // nowhere inline to show — it toasts instead.
  const failed = (what: string) => (err: unknown) =>
    toast.error(err instanceof Error && err.message ? err.message : `Couldn't ${what} the promotion`)
  const createMutation = useMutation({
    mutationFn: createPromotionCampaign,
    onSuccess: () => {
      toast.success("Promotion added")
      invalidate()
    },
    onError: failed("add"),
  })
  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; payload: Partial<PromotionCampaignWritePayload> }) =>
      updatePromotionCampaign(vars.id, vars.payload),
    onSuccess: () => {
      toast.success("Promotion updated")
      invalidate()
    },
    onError: failed("update"),
  })
  const deleteMutation = useMutation({
    mutationFn: deletePromotionCampaign,
    onSuccess: () => {
      toast.success("Promotion deleted")
      invalidate()
    },
    onError: failed("delete"),
  })

  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(false)
  const [formMode, setFormMode] = React.useState<"add" | "edit">("add")
  const [activeCampaign, setActiveCampaign] = React.useState<PromotionCampaign | null>(null)

  const [isDetailOpen, setIsDetailOpen] = React.useState<boolean>(false)
  const [detailCampaign, setDetailCampaign] = React.useState<PromotionCampaign | null>(null)

  const [isResultsOpen, setIsResultsOpen] = React.useState<boolean>(false)
  const [resultsCampaign, setResultsCampaign] = React.useState<PromotionCampaign | null>(null)

  const [deleteTargetId, setDeleteTargetId] = React.useState<string | null>(null)

  // Whether the empty state below is because of an active filter/search
  // choice, or because there's simply nothing to show yet — the message
  // shouldn't blame a filter the user never touched.
  const hasActiveFilters =
    selectedBrand !== "All" ||
    dateRange.startDate !== "" ||
    dateRange.endDate !== ""
  const emptyStateMessage = hasActiveFilters
    ? "No Promotions Match the Selected Filters"
    : "No Promotion Campaigns Yet"

  const handleClearFilters = () => {
    setSelectedBrand("All")
    setDateRange({ startDate: "", endDate: "" })
  }

  const handleOpenAdd = () => {
    setFormMode("add")
    setActiveCampaign(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (c: PromotionCampaign) => {
    setFormMode("edit")
    setActiveCampaign(c)
    setIsFormOpen(true)
  }

  const handleOpenDetail = (c: PromotionCampaign) => {
    setDetailCampaign(c)
    setIsDetailOpen(true)
  }

  const handleOpenResults = (c: PromotionCampaign) => {
    setResultsCampaign(c)
    setIsResultsOpen(true)
  }

  const handleConfirmDelete = () => {
    if (deleteTargetId) deleteMutation.mutate(deleteTargetId)
    setDeleteTargetId(null)
  }

  // formMode (not saved.id, which the form always fills) is what
  // distinguishes a create from an edit.
  const handleSaveCampaign = (saved: PromotionCampaign) => {
    if (formMode === "edit") {
      updateMutation.mutate({ id: saved.id, payload: { ...toWritePayload(saved), ...toResultsPayload(saved) } })
    } else {
      // Never include results fields on create — the backend rejects them
      // (see toWritePayload's comment).
      createMutation.mutate(toWritePayload(saved))
    }
  }

  // orders/totalGmv/totalUsed/totalDiscountAmt/remarks are real backend
  // fields — persisted via the same update endpoint as the main form.
  // updatedBy/updatedAt come back from that same response (set server-side,
  // see PromotionCampaignApiModel's comment) once invalidate() refetches.
  const handleSaveResults = (saved: PromotionCampaign) => {
    updateMutation.mutate({ id: saved.id, payload: toResultsPayload(saved) })
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Promotion Campaigns
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Vouchers, discounts & promo events by brand
          </p>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Brand Filter */}
          <Select
            value={selectedBrand}
            onValueChange={(val) => val && setSelectedBrand(val)}
            onOpenChange={(open) => open && setBrandSelectOpened(true)}
          >
            <SelectTrigger className="h-9 min-w-[85px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>{(val: string) => `Brand: ${val === "All" ? val : brandName(val)}`}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[110px]">
              {BRAND_OPTIONS.map((b) => (
                <SelectItem key={b} value={b}>
                  {b === "All" ? b : brandName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date Range Filter */}
          <DateRangeFilter
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={setDateRange}
          />

          {/* Clear filters — always shown, disabled until something is filtered */}
          <ClearFilterButton active={hasActiveFilters} onClick={handleClearFilters} />

          {/* + Add Promotion Button */}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="group/icon flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            <Plus className="size-3.5 stroke-[2.5] transition-transform duration-200 group-hover/icon:rotate-90" />
            <span>Add Promotion</span>
          </button>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[1050px] text-left text-xs">
            {/* Table Header */}
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <th className="py-2.5 px-4 font-semibold">Date</th>
                <th className="py-2.5 px-4 font-semibold">Brand</th>
                <th className="py-2.5 px-4 font-semibold">Campaign Name</th>
                <th className="py-2.5 px-4 font-semibold">Platform</th>
                <th className="py-2.5 px-4 font-semibold">Promo Type</th>
                <th className="py-2.5 px-4 font-semibold">Orders</th>
                <th className="py-2.5 px-4 font-semibold">Total GMV</th>
                <th className="py-2.5 px-4 font-semibold">Updated By</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {isLoading ? (
                <TableSkeletonRows columns={9} rows={6} />
              ) : isError ? (
                <TableErrorRow columns={9} error={error} fallback="Failed to load promotion campaigns" onRetry={() => refetch()} />
              ) : paginatedItems.length > 0 ? (
                paginatedItems.map((row, idx) => {
                  const isActive = row.status === "Active"

                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleOpenDetail(row)}
                      className={`cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/30 ${
                        idx % 2 === 1 ? "bg-muted/50" : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.dateLabel}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {brandName(row.brand)}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.campaignName}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.platform}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.promoType || "—"}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.orders?.toLocaleString() ?? "–"}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-muted-foreground">
                        {row.totalGmv !== undefined ? `฿${formatCurrency(row.totalGmv)}` : "–"}
                      </td>
                      <td className="py-2.5 px-4 font-normal text-foreground">
                        {row.updatedBy || "—"}
                        {row.updatedBy && row.updatedAtIso && (
                          <RelativeTime
                            value={row.updatedAtIso}
                            title={row.updatedAt}
                            className="block w-fit text-[11px] whitespace-nowrap text-muted-foreground"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-normal">
                        <div className="flex items-center gap-1.5">
                          {isActive ? (
                            <>
                              {/* View */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenDetail(row)
                                }}
                                title="View Promotion"
                                className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                              >
                                <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                              </button>

                              {/* Edit */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenEdit(row)
                                }}
                                title="Edit Promotion"
                                className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                              >
                                <Pencil className="size-3.5" />
                              </button>

                              {/* Update Results */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenResults(row)
                                }}
                                title="Update Promotion Results"
                                className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600 dark:hover:border-amber-900/60 dark:hover:bg-amber-950/30 dark:hover:text-amber-400"
                              >
                                <BarChart2 className="size-3.5" />
                              </button>

                              {/* Delete */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setDeleteTargetId(row.id)
                                }}
                                title="Delete Promotion"
                                className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              {/* View */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenDetail(row)
                                }}
                                title="View Promotion"
                                className="group/icon flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                              >
                                <Eye className="size-3.5 transition-transform duration-150 group-hover/icon:scale-110" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <TableEmptyRow columns={9} title={emptyStateMessage} onClearFilters={hasActiveFilters ? handleClearFilters : undefined} />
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
      <PromotionFormModal
        isOpen={isFormOpen}
        mode={formMode}
        campaign={activeCampaign}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveCampaign}
      />

      <PromotionDetailModal
        isOpen={isDetailOpen}
        campaign={detailCampaign}
        onClose={() => setIsDetailOpen(false)}
      />

      <PromotionResultsModal
        isOpen={isResultsOpen}
        campaign={resultsCampaign}
        onClose={() => setIsResultsOpen(false)}
        onSave={handleSaveResults}
      />

      <DeletePromotionModal
        isOpen={deleteTargetId !== null}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
