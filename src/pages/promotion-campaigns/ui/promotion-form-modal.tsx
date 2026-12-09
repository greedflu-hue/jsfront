import * as React from "react"
import { CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { getCurrentIsoDate, getTodayParts } from "@/shared/lib/date-filter"
import { formatCurrency } from "@/shared/lib/format-currency"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { TimePicker } from "@/shared/ui/time-picker"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { computePromotionStatus } from "../model/types"
import type {
  PromotionCampaign,
  PromotionPlatform,
  PromotionType,
} from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"

const PLATFORMS: PromotionPlatform[] = ["All", "Shopee", "TikTok", "Lazada"]

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function isoFromParts(year: number, month: number, day: number): string {
  return `${year}-${(month + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`
}

function partsFromIso(iso?: string) {
  if (!iso) return null
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10))
  if (!y || !m || !d) return null
  return { year: y, month: m - 1, day: d }
}

function formatRangeLabel(startIso: string, endIso: string): string {
  const start = partsFromIso(startIso)
  const end = partsFromIso(endIso)
  if (!start || !end) return ""

  if (startIso === endIso) {
    return `${start.day} ${MONTHS_SHORT[start.month]} ${start.year}`
  }
  if (start.month === end.month && start.year === end.year) {
    return `${start.day}–${end.day} ${MONTHS_SHORT[end.month]} ${end.year}`
  }
  return `${start.day} ${MONTHS_SHORT[start.month]} – ${end.day} ${MONTHS_SHORT[end.month]} ${end.year}`
}

interface DateRangePickerProps {
  startDate: string
  endDate: string
  onChange: (startIso: string, endIso: string) => void
}

function DateRangePicker({ startDate, endDate, onChange }: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const initial = partsFromIso(startDate) ?? getTodayParts()
  const [currentMonth, setCurrentMonth] = React.useState(initial.month)
  const [currentYear, setCurrentYear] = React.useState(initial.year)
  const [pendingStart, setPendingStart] = React.useState<string>(startDate)
  const [pendingEnd, setPendingEnd] = React.useState<string>(endDate)
  const [selectingEnd, setSelectingEnd] = React.useState(false)

  const daysInMonth = React.useMemo(
    () => new Date(currentYear, currentMonth + 1, 0).getDate(),
    [currentYear, currentMonth]
  )
  const firstDayIndex = React.useMemo(() => {
    const day = new Date(currentYear, currentMonth, 1).getDay()
    return day === 0 ? 6 : day - 1
  }, [currentYear, currentMonth])

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear((y) => y - 1)
    } else {
      setCurrentMonth((m) => m - 1)
    }
  }

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear((y) => y + 1)
    } else {
      setCurrentMonth((m) => m + 1)
    }
  }

  const handleDayClick = (day: number) => {
    const iso = isoFromParts(currentYear, currentMonth, day)

    if (!selectingEnd) {
      setPendingStart(iso)
      setPendingEnd(iso)
      setSelectingEnd(true)
      return
    }

    const finalStart = iso < pendingStart ? iso : pendingStart
    const finalEnd = iso < pendingStart ? pendingStart : iso
    setPendingStart(finalStart)
    setPendingEnd(finalEnd)
    setSelectingEnd(false)
    onChange(finalStart, finalEnd)
    setOpen(false)
  }

  const label = formatRangeLabel(startDate, endDate)

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setSelectingEnd(false)
      }}
    >
      <PopoverTrigger className="flex h-10 w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-card px-3 text-xs text-foreground shadow-2xs transition-colors hover:border-foreground/30 focus:outline-none focus:ring-1 focus:ring-primary">
        {label ? (
          <span className="font-medium text-foreground">{label}</span>
        ) : (
          <span className="text-muted-foreground/60">Select Date Range</span>
        )}
        <CalendarIcon className="size-3.5 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[280px] rounded-2xl border border-border bg-card p-3.5 shadow-xl ring-1 ring-border z-60"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <div className="text-xs font-bold text-foreground">
            {MONTHS_FULL[currentMonth]} {currentYear}
          </div>
          <button
            type="button"
            onClick={handleNextMonth}
            className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>

        <p className="pt-2 text-[10px] font-medium text-muted-foreground">
          {selectingEnd ? "Pick the end date" : "Pick the start date"}
        </p>

        <div className="grid grid-cols-7 gap-1 pt-1 pb-1 text-center text-[10px] font-semibold text-muted-foreground">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="h-7" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1
            const iso = isoFromParts(currentYear, currentMonth, dayNum)
            const inRange = pendingStart && pendingEnd && iso >= pendingStart && iso <= pendingEnd
            const isEndpoint = iso === pendingStart || iso === pendingEnd

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => handleDayClick(dayNum)}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-xs transition-all font-medium",
                  isEndpoint
                    ? "bg-primary font-bold text-primary-foreground shadow-xs shadow-primary/30"
                    : inRange
                    ? "bg-primary/15 text-foreground font-semibold"
                    : "text-foreground hover:bg-muted/70 hover:font-bold active:scale-95"
                )}
              >
                {dayNum}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

interface PromotionFormModalProps {
  isOpen: boolean
  mode: "add" | "edit"
  campaign: PromotionCampaign | null
  onClose: () => void
  onSave: (campaign: PromotionCampaign) => void
}

function SectionHeading({ title }: { title: string }) {
  return (
    <h4 className="border-t border-border/70 pt-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {title}
    </h4>
  )
}

function PromotionFormModalContent({
  mode,
  campaign,
  onClose,
  onSave,
}: {
  mode: "add" | "edit"
  campaign: PromotionCampaign | null
  onClose: () => void
  onSave: (campaign: PromotionCampaign) => void
}) {
  const brandName = useBrandName()
  const isEdit = mode === "edit" && campaign !== null
  const [brandSelectOpened, setBrandSelectOpened] = React.useState(false)
  const BRANDS = useBrandCodes(brandSelectOpened)

  const [brand, setBrand] = React.useState<string>(campaign?.brand || BRANDS[0] || "")
  const [platform, setPlatform] = React.useState<PromotionPlatform>(campaign?.platform || "All")
  const [campaignName, setCampaignName] = React.useState<string>(campaign?.campaignName || "")
  const [startDate, setStartDate] = React.useState<string>(campaign?.startDate || "")
  const [endDate, setEndDate] = React.useState<string>(campaign?.endDate || "")
  // Existing records can carry either "HH:MM" (this form's own format) or
  // "HH.MM" (seen from data entered directly against the API) — normalize
  // the separator so both parse into the Hour/Minute selects correctly.
  const initialTimeSlot = campaign?.timeSlot
    ? campaign.timeSlot.split(/[–-]/).map((t) => t.trim().replace(".", ":"))
    : []
  const [startTime, setStartTime] = React.useState<string>(initialTimeSlot[0] || "")
  const [endTime, setEndTime] = React.useState<string>(initialTimeSlot[1] || "")
  const [promoType, setPromoType] = React.useState<PromotionType>(campaign?.promoType || "")

  const [minSpend, setMinSpend] = React.useState<string>(campaign?.minSpend?.toString() || "")
  const [maxCap, setMaxCap] = React.useState<string>(campaign?.maxCap?.toString() || "")
  const [qty, setQty] = React.useState<string>(campaign?.qty?.toLocaleString() || "")
  const [discountRule, setDiscountRule] = React.useState<string>(campaign?.discountRule || "")
  const [internalNotes, setInternalNotes] = React.useState<string>(campaign?.internalNotes || "")

  // Read-only pass-through now — Budget & Results is edited from the
  // separate Update Results modal, not here, so these are never set by
  // this form; they just carry the campaign's existing values through.
  const orders = campaign?.orders?.toLocaleString() || ""
  const totalGmv = campaign?.totalGmv ? formatCurrency(campaign.totalGmv) : ""
  const totalUsed = campaign?.totalUsed?.toLocaleString() || ""
  const totalDiscountAmt = campaign?.totalDiscountAmt ? formatCurrency(campaign.totalDiscountAmt) : ""

  const parseNum = (v: string) => {
    const trimmed = v.trim()
    if (trimmed === "") return undefined
    const n = Number(trimmed.replace(/,/g, ""))
    return Number.isNaN(n) ? undefined : n
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const finalStart = startDate || getCurrentIsoDate()
    const finalEnd = endDate || finalStart

    const updatedCampaign: PromotionCampaign = {
      ...(campaign ?? {}),
      id: campaign?.id || `promo-${Date.now()}`,
      dateLabel: formatRangeLabel(finalStart, finalEnd) || finalStart,
      startDate: finalStart,
      endDate: finalEnd,
      brand,
      platform,
      campaignName: campaignName || "Untitled Promotion",
      timeSlot: startTime && endTime ? `${startTime} – ${endTime}` : undefined,
      promoType,
      minSpend: parseNum(minSpend),
      maxCap: parseNum(maxCap),
      qty: parseNum(qty),
      discountRule: discountRule || undefined,
      internalNotes: internalNotes || undefined,
      // No hardcoded "Active" — status is derived from dates now (see
      // computePromotionStatus), not stored/sent as a real field.
      status: computePromotionStatus({ startDate: finalStart, endDate: finalEnd }),
      orders: parseNum(orders),
      totalGmv: parseNum(totalGmv),
      totalUsed: parseNum(totalUsed),
      totalDiscountAmt: parseNum(totalDiscountAmt),
    }

    onSave(updatedCampaign)
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([brand, platform, campaignName, startDate, endDate, startTime, endTime, promoType, minSpend, maxCap, qty, discountRule, internalNotes], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div
          className={cn(
            "flex justify-between border-b border-border/80 px-6 py-4",
            isEdit && campaign.updatedBy ? "items-start" : "items-center"
          )}
        >
          <div>
            <h3 className="text-base font-bold text-foreground leading-tight">
              {isEdit
                ? `Edit Promotion — ${campaign.campaignName}, ${brandName(campaign.brand)}`
                : "Add Promotion"}
            </h3>
            {isEdit && campaign.updatedBy && (
              <p className="mt-1 text-xs text-muted-foreground">
                Last updated by {campaign.updatedBy} · {campaign.updatedAt}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={guard.requestClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground shrink-0 ml-3"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Brand</label>
              <Select
                value={brand}
                onValueChange={(val) => val && setBrand(val)}
                onOpenChange={(open) => open && setBrandSelectOpened(true)}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Brand">{(v: string) => (v ? brandName(v) : "Select Brand")}</SelectValue>
                </SelectTrigger>
                <SelectContent className="min-w-[150px]">
                  {BRANDS.map((b) => (
                    <SelectItem key={b} value={b}>
                      {brandName(b)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Platform</label>
              <Select
                value={platform}
                onValueChange={(val) => val && setPlatform(val as PromotionPlatform)}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Platform" />
                </SelectTrigger>
                <SelectContent className="min-w-[150px]">
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Campaign Name
            </label>
            <input
              type="text"
              required
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Shopee 9.9 Mega Sale"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Promo Period (Date Range)
            </label>
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(s, e) => {
                setStartDate(s)
                setEndDate(e)
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Start Time
              </label>
              <TimePicker value={startTime} onChange={setStartTime} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                End Time
              </label>
              <TimePicker value={endTime} onChange={setEndTime} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Promo Type</label>
            <input
              type="text"
              value={promoType}
              onChange={(e) => setPromoType(e.target.value)}
              placeholder="e.g. Voucher"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Discount & Limits */}
          <SectionHeading title="Discount & Limits" />
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Min Spend (฿)
              </label>
              <input
                type="text"
                value={minSpend}
                onChange={(e) => setMinSpend(e.target.value)}
                placeholder="0"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Max Cap (฿)
              </label>
              <input
                type="text"
                value={maxCap}
                onChange={(e) => setMaxCap(e.target.value)}
                placeholder="0"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Qty</label>
              <input
                type="text"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="0"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Discount Rule
              </label>
              <input
                type="text"
                value={discountRule}
                onChange={(e) => setDiscountRule(e.target.value)}
                placeholder="e.g. 99 THB off"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Internal Notes
            </label>
            <textarea
              rows={2}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-border bg-card p-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

        </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 px-6 py-4">
            <button
              type="button"
              onClick={guard.requestClose}
              className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
            >
              {isEdit ? "Save Changes" : "Create Promotion"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function PromotionFormModal(props: PromotionFormModalProps) {
  if (!props.isOpen) return null
  return (
    <PromotionFormModalContent
      key={props.campaign?.id ? `${props.mode}-${props.campaign.id}` : `open-${props.mode}`}
      mode={props.mode}
      campaign={props.campaign}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
