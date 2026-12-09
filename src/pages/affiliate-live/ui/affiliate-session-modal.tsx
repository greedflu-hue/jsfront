import * as React from "react"
import {
  CalendarIcon,
  Clock,
  ChevronDownIcon,
  ChevronLeft,
  ChevronRight,
  X,
  XCircle,
} from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { getCurrentDayLabel, getTodayParts } from "@/shared/lib/date-filter"
import { formatTimeRange } from "@/shared/lib/format-time-range"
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
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { useQuery } from "@tanstack/react-query"
import { fetchCreators } from "@/shared/api/creators"
import { MAX_PAGE_LIMIT } from "@/shared/api/pagination"
import type {
  AffiliateSession,
  AffiliatePlatform,
  AffiliateType,
  AffiliateStatus,
} from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"

const PLATFORMS: AffiliatePlatform[] = ["Shopee", "TikTok", "Lazada"]
const TYPES: AffiliateType[] = ["Paid", "Unpaid"]

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

// Generate 15-minute time intervals across 24 hours
const TIME_OPTIONS = Array.from({ length: 24 * 4 }, (_, i) => {
  const h = Math.floor(i / 4).toString().padStart(2, "0")
  const m = ((i % 4) * 15).toString().padStart(2, "0")
  return `${h}:${m}`
})

interface ModalDatePickerProps {
  value: string
  onChange: (dateStr: string) => void
  placeholder?: string
  hasError?: boolean
}

function ModalDatePicker({
  value,
  onChange,
  placeholder = getCurrentDayLabel(),
  hasError = false,
}: ModalDatePickerProps) {
  const [open, setOpen] = React.useState(false)

  const parsedDate = React.useMemo(() => {
    if (!value) return getTodayParts()
    const today = getTodayParts()
    const parts = value.split(" ")
    const d = parseInt(parts[0], 10)
    const mStr = parts[1] || MONTHS_SHORT[today.month]
    const y = parseInt(parts[2] || String(today.year), 10)
    const mIdx = MONTHS_SHORT.findIndex(
      (m) => m.toLowerCase() === mStr.toLowerCase().slice(0, 3)
    )
    return {
      day: isNaN(d) ? today.day : d,
      month: mIdx >= 0 ? mIdx : today.month,
      year: isNaN(y) ? today.year : y,
    }
  }, [value])

  const [currentMonth, setCurrentMonth] = React.useState(parsedDate.month)
  const [currentYear, setCurrentYear] = React.useState(parsedDate.year)

  const daysInMonth = React.useMemo(() => {
    return new Date(currentYear, currentMonth + 1, 0).getDate()
  }, [currentYear, currentMonth])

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

  const handleSelectDay = (day: number, month = currentMonth, year = currentYear) => {
    const formatted = `${day} ${MONTHS_SHORT[month]} ${year}`
    onChange(formatted)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex h-10 w-full cursor-pointer items-center justify-between rounded-xl border bg-card px-3 text-xs text-foreground shadow-2xs transition-colors hover:border-foreground/30 focus:outline-none focus:ring-1",
          hasError
            ? "border-destructive focus:ring-destructive text-destructive font-medium"
            : "border-border focus:ring-primary"
        )}
      >
        <span className="flex items-center gap-2">
          <CalendarIcon className={cn("size-3.5", hasError ? "text-destructive" : "text-muted-foreground")} />
          {value ? (
            <span className={cn("font-medium", hasError ? "text-destructive" : "text-foreground")}>{value}</span>
          ) : (
            <span className="text-muted-foreground/60">{placeholder}</span>
          )}
        </span>
        <ChevronDownIcon className={cn("size-3.5", hasError ? "text-destructive" : "text-muted-foreground")} />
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

        <div className="grid grid-cols-7 gap-1 pt-2 pb-1 text-center text-[10px] font-semibold text-muted-foreground">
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
            const isSelected =
              value.startsWith(`${dayNum} `) &&
              (value.includes(MONTHS_SHORT[currentMonth]) ||
                value.includes(MONTHS_FULL[currentMonth]))

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => handleSelectDay(dayNum)}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-xs transition-all font-medium",
                  isSelected
                    ? "bg-primary font-bold text-primary-foreground shadow-xs shadow-primary/30"
                    : "text-foreground hover:bg-muted/70 hover:font-bold active:scale-95"
                )}
              >
                {dayNum}
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              const today = getTodayParts()
              setCurrentMonth(today.month)
              setCurrentYear(today.year)
              handleSelectDay(today.day, today.month, today.year)
            }}
            className="cursor-pointer rounded-md px-2 py-1 text-primary hover:bg-primary/10 font-semibold transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              const tomorrow = new Date()
              tomorrow.setDate(tomorrow.getDate() + 1)
              const month = tomorrow.getMonth()
              const year = tomorrow.getFullYear()
              setCurrentMonth(month)
              setCurrentYear(year)
              handleSelectDay(tomorrow.getDate(), month, year)
            }}
            className="cursor-pointer rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            Tomorrow
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

interface AffiliateSessionModalProps {
  isOpen: boolean
  mode: "add" | "edit" | "duplicate"
  session: AffiliateSession | null
  existingSessions?: AffiliateSession[]
  onClose: () => void
  onSave: (session: AffiliateSession) => void
}

function formatSessionDate(dateStr?: string, fullDateStr?: string): string {
  const currentYear = getTodayParts().year
  if (dateStr && !dateStr.includes(String(currentYear)) && !dateStr.includes("-")) {
    return `${dateStr} ${currentYear}`
  }
  if (fullDateStr) {
    if (fullDateStr.includes("-")) {
      const [y, m, d] = fullDateStr.split("-")
      const mIdx = parseInt(m, 10) - 1
      if (mIdx >= 0 && mIdx < 12) {
        return `${parseInt(d, 10)} ${MONTHS_SHORT[mIdx]} ${y}`
      }
    }
    return fullDateStr
  }
  return dateStr || ""
}

function AffiliateSessionModalContent({
  mode,
  session,
  existingSessions = [],
  onClose,
  onSave,
}: {
  mode: "add" | "edit" | "duplicate"
  session: AffiliateSession | null
  existingSessions?: AffiliateSession[]
  onClose: () => void
  onSave: (session: AffiliateSession) => void
}) {
  const brandName = useBrandName()
  const isEdit = mode === "edit" && session !== null
  const isDuplicate = mode === "duplicate" && session !== null
  const currentYear = getTodayParts().year
  const [viewState, setViewState] = React.useState<"form" | "cancel_confirm">("form")
  const [brandSelectOpened, setBrandSelectOpened] = React.useState(false)
  const BRANDS = useBrandCodes(brandSelectOpened)

  const [brand, setBrand] = React.useState<string>(session?.brand || BRANDS[0] || "")
  const [platform, setPlatform] = React.useState<AffiliatePlatform>(session?.platform || "Shopee")
  const [campaign, setCampaign] = React.useState<string>(session?.campaign || "")
  const [date, setDate] = React.useState<string>(
    formatSessionDate(session?.date, session?.fullDate)
  )

  const initialTimes = session?.time && /[–-]/.test(session.time) ? session.time.split(/[–-]/).map((t) => t.trim()) : []
  const [startTime, setStartTime] = React.useState<string>(initialTimes[0] || "")
  const [endTime, setEndTime] = React.useState<string>(initialTimes[1] || "")

  const [creator, setCreator] = React.useState<string>(session?.creator || "")

  // Creator options come from the real roster (GET /creators, first page
  // of 100) instead of a fixed list; nothing is preselected. The session's
  // own creator is kept as an option even if it isn't on that page.
  const { data: creatorsPage } = useQuery({
    queryKey: ["creators", { limit: MAX_PAGE_LIMIT }],
    queryFn: () => fetchCreators({ limit: MAX_PAGE_LIMIT }),
  })
  const creatorOptions = React.useMemo(() => {
    const names = new Set((creatorsPage?.data ?? []).map((c) => c.accountName))
    if (session?.creator) names.add(session.creator)
    return [...names].sort((x, y) => x.localeCompare(y))
  }, [creatorsPage, session?.creator])
  const [type, setType] = React.useState<AffiliateType>(session?.type || "Paid")

  const [cancellationReason, setCancellationReason] = React.useState<string>("")
  const [cancelAttempted, setCancelAttempted] = React.useState<boolean>(false)

  // No time picked yet reads as "Time TBD" — same label toLiveSession uses
  // for a booked slot with no time — rather than a made-up 20:00–22:00.
  const formattedTime = startTime && endTime ? `${startTime} – ${endTime}` : "Time TBD"
  const displayDate = date.replace(` ${currentYear}`, "").trim() || date

  const hasConflict = React.useMemo(() => {
    if (!isDuplicate) return false
    return existingSessions.some((s) => {
      const sDateNorm = s.date.replace(` ${currentYear}`, "").trim()
      const currDateNorm = displayDate.replace(` ${currentYear}`, "").trim()
      return (
        s.brand.toLowerCase() === brand.toLowerCase() &&
        s.platform.toLowerCase() === platform.toLowerCase() &&
        s.creator.toLowerCase() === creator.toLowerCase() &&
        sDateNorm.toLowerCase() === currDateNorm.toLowerCase() &&
        s.time.trim() === formattedTime.trim()
      )
    })
  }, [isDuplicate, existingSessions, brand, platform, creator, displayDate, formattedTime, currentYear])

  const handleSaveScheduled = (e: React.FormEvent) => {
    e.preventDefault()

    const finalDate = date || getCurrentDayLabel()
    const finalDisplayDate = finalDate.replace(` ${currentYear}`, "").trim() || finalDate

    const newId = isDuplicate ? `aff-${Date.now()}` : session?.id || `aff-${Date.now()}`

    const updatedSession: AffiliateSession = {
      ...(session ?? {}),
      id: newId,
      date: finalDisplayDate,
      fullDate: finalDate,
      brand,
      creator,
      platform,
      type,
      campaign,
      time: formattedTime,
      status: "Scheduled" as AffiliateStatus,
      revenue: "—",
      rawRevenue: 0,
    }

    onSave(updatedSession)
    onClose()
  }

  const handleConfirmCancel = () => {
    setCancelAttempted(true)
    if (!cancellationReason.trim()) {
      return
    }

    const finalDate = date || getCurrentDayLabel()
    const finalDisplayDate = finalDate.replace(` ${currentYear}`, "").trim() || finalDate

    const cancelledSession: AffiliateSession = {
      id: session?.id || `aff-${Date.now()}`,
      date: finalDisplayDate,
      fullDate: finalDate,
      brand,
      creator,
      platform,
      type,
      campaign,
      time: formattedTime,
      status: "Cancelled" as AffiliateStatus,
      revenue: "—",
      rawRevenue: 0,
      notes: cancellationReason.trim(),
      cancellationReason: cancellationReason.trim(),
    }

    onSave(cancelledSession)
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([brand, platform, campaign, date, startTime, endTime, creator, type, cancellationReason], onClose)
  useEscapeKey(true, guard.requestClose)

  if (viewState === "cancel_confirm") {
    const isReasonEmpty = cancelAttempted && !cancellationReason.trim()

    return (
      <div
        data-modal
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
        onClick={guard.requestClose}
      >
        <div
          className="relative flex w-full max-w-[480px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
          onClick={(e) => e.stopPropagation()}
        >
          {guard.dialog}
          <div className="flex items-center justify-between border-b border-border/80 px-6 py-4">
            <h3 className="text-base font-bold text-foreground">
              Cancel Affiliate Live Session
            </h3>
            <button
              type="button"
              onClick={guard.requestClose}
              className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-amber-200/80 bg-[#fef6ee] dark:bg-amber-950/30 p-3.5 text-xs text-[#9c4221] dark:text-amber-200 leading-relaxed font-normal">
              This live will be marked as Cancelled — it will not go live as Scheduled.
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Reason for Cancellation <span className="text-destructive">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="e.g. TikTok platform outage during scheduled slot"
                className={`w-full rounded-xl border p-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none transition-colors shadow-2xs ${
                  isReasonEmpty
                    ? "border-destructive bg-destructive/5 focus:ring-1 focus:ring-destructive"
                    : "border-destructive/80 focus:border-destructive focus:ring-1 focus:ring-destructive bg-card"
                }`}
              />
              <p className="mt-1.5 text-[11px] font-medium text-destructive">
                Required — can't Confirm Cancellation without a reason
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 px-6 py-3.5 bg-muted/10">
            <button
              type="button"
              onClick={() => setViewState("form")}
              className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="flex h-9 cursor-pointer items-center rounded-lg bg-[#b91c1c] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#991b1b] active:scale-[0.98]"
            >
              Confirm Cancel
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4">
          <h3 className="text-base font-bold text-foreground">
            {isDuplicate
              ? "Duplicate Affiliate Live Session"
              : isEdit
              ? "Edit Affiliate Live Session"
              : "Add Affiliate Live Session"}
          </h3>

          <button
            type="button"
            onClick={guard.requestClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveScheduled} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isDuplicate && session && (
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/80 dark:bg-blue-950/30 p-3.5 text-xs text-blue-800 dark:text-blue-200 leading-relaxed font-normal">
              Duplicating entry from {session.date} — {brandName(session.brand)} · {session.platform} · {session.creator} · {formatTimeRange(session.time)}. Change the date or time before saving.
            </div>
          )}

          {/* Brand & Platform */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Brand
              </label>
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
              <label className="block text-xs font-semibold text-foreground mb-1">
                Platform
              </label>
              <Select
                value={platform}
                onValueChange={(val) => val && setPlatform(val as AffiliatePlatform)}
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

          {/* Campaign */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Campaign
            </label>
            <input
              type="text"
              required
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
              placeholder="September BAU"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Date Picker with Conflict Error State */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Date
            </label>
            <ModalDatePicker
              value={date}
              onChange={setDate}
              placeholder={getCurrentDayLabel()}
              hasError={hasConflict}
            />
            {hasConflict && (
              <p className="mt-1.5 text-[11px] font-medium text-destructive leading-normal">
                A live session for {brandName(brand)} · {platform} · {creator} already exists at this date & time. Change the date or time before saving.
              </p>
            )}
          </div>

          {/* Start Time & End Time */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Start Time
              </label>
              <Select
                value={startTime}
                onValueChange={(val) => val && setStartTime(val)}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="20:00" />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-56 min-w-[130px]">
                  {TIME_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                End Time
              </label>
              <Select
                value={endTime}
                onValueChange={(val) => val && setEndTime(val)}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="22:00" />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-56 min-w-[130px]">
                  {TIME_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Creator */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Creator
            </label>
            <Select value={creator} onValueChange={(val) => val && setCreator(val)}>
              <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                <SelectValue placeholder="Select Creator" />
              </SelectTrigger>
              <SelectContent className="min-w-[180px]">
                {creatorOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Type
            </label>
            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "flex h-8 cursor-pointer items-center rounded-lg px-4 text-xs font-bold transition-all active:scale-[0.98]",
                    type === t
                      ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

          {/* Footer */}
          <div
            className={cn(
              "flex items-center border-t border-border/80 px-6 py-4",
              !isDuplicate ? "justify-between" : "justify-end"
            )}
          >
            {/* Red Cancel Icon Button in Add / Edit mode */}
            {!isDuplicate && (
              <button
                type="button"
                onClick={() => {
                  setCancellationReason("")
                  setCancelAttempted(false)
                  setViewState("cancel_confirm")
                }}
                title="Cancel Affiliate Live"
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border/90 bg-card text-red-500 transition-colors hover:border-red-300 hover:bg-red-50/60 dark:hover:bg-red-950/40"
              >
                <XCircle className="size-4.5 text-red-500 stroke-[1.8]" />
              </button>
            )}

            {/* Right Buttons: Cancel + Save as Scheduled */}
            <div className="flex items-center gap-2.5">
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
                Save as Scheduled
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export function AffiliateSessionModal(props: AffiliateSessionModalProps) {
  if (!props.isOpen) return null
  return (
    <AffiliateSessionModalContent
      key={
        props.session?.id
          ? `${props.mode}-${props.session.id}`
          : props.isOpen
          ? `open-${props.mode}`
          : "closed"
      }
      {...props}
    />
  )
}
