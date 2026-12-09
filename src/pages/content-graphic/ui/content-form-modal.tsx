import * as React from "react"
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { getCurrentDayLabel, getTodayParts } from "@/shared/lib/date-filter"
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
import type {
  ContentItem,
  ContentPillar,
  ContentPlatform,
  ContentFormat,
  ContentStatus,
} from "../model/types"
import { formatDayDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"

const PILLARS: ContentPillar[] = [
  "Selling Content",
  "Product Review",
  "Trend Adaptive",
  "Education",
  "Lifestyle",
]
const PLATFORMS: ContentPlatform[] = ["TikTok", "TikTok/Reels", "IG/Facebook", "X"]
const FORMATS: ContentFormat[] = [
  "Image",
  "Short Video",
  "Infographic",
  "Long Article",
  "Short Article",
]
// An imported row can carry a pillar/format outside the fixed lists (see
// types.ts) — keep it pickable so opening Edit doesn't silently blank it.
function withCurrent<T extends string>(options: T[], current?: T): T[] {
  return current && !options.includes(current) ? [...options, current] : options
}

const STATUSES: ContentStatus[] = [
  "In Plan",
  "Shooting",
  "Editing",
  "Brief AW",
  "Waiting for Approval",
  "Schedule",
  "Posted",
]

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function ModalDatePicker({
  value,
  onChange,
  placeholder = getCurrentDayLabel(),
}: {
  value: string
  onChange: (dateStr: string) => void
  placeholder?: string
}) {
  const [open, setOpen] = React.useState(false)

  const parsedDate = React.useMemo(() => {
    if (!value) return getTodayParts()
    const today = getTodayParts()
    const parts = value.split(" ")
    const d = parseInt(parts[0], 10)
    const mStr = parts[1] || MONTHS_SHORT[today.month]
    const y = parseInt(parts[2] || String(today.year), 10)
    const mIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === mStr.toLowerCase().slice(0, 3))
    return {
      day: isNaN(d) ? today.day : d,
      month: mIdx >= 0 ? mIdx : today.month,
      year: isNaN(y) ? today.year : y,
    }
  }, [value])

  const [currentMonth, setCurrentMonth] = React.useState(parsedDate.month)
  const [currentYear, setCurrentYear] = React.useState(parsedDate.year)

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

  const handleSelectDay = (day: number) => {
    onChange(`${day} ${MONTHS_SHORT[currentMonth]} ${currentYear}`)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex h-10 w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-card px-3 text-xs text-foreground shadow-2xs transition-colors hover:border-foreground/30 focus:outline-none focus:ring-1 focus:ring-primary">
        <span className="flex items-center gap-2">
          <CalendarIcon className="size-3.5 text-muted-foreground" />
          {value ? (
            <span className="font-medium text-foreground">{value}</span>
          ) : (
            <span className="text-muted-foreground/60">{placeholder}</span>
          )}
        </span>
        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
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
              (value.includes(MONTHS_SHORT[currentMonth]) || value.includes(MONTHS_FULL[currentMonth]))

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
      </PopoverContent>
    </Popover>
  )
}

function formatDisplayDate(fullDate?: string): string {
  if (!fullDate) return ""
  const [y, m, d] = fullDate.split("-")
  const mIdx = parseInt(m, 10) - 1
  if (mIdx >= 0 && mIdx < 12) {
    return `${parseInt(d, 10)} ${MONTHS_SHORT[mIdx]} ${y}`
  }
  return fullDate
}

function toIsoDate(displayDate: string): string {
  const today = getTodayParts()
  const parts = displayDate.split(" ")
  const day = parseInt(parts[0], 10)
  const mStr = (parts[1] || MONTHS_SHORT[today.month]).toLowerCase().slice(0, 3)
  const year = parseInt(parts[2] || String(today.year), 10)
  const mIdx = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === mStr)
  const month = (mIdx >= 0 ? mIdx : today.month) + 1
  return `${year}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`
}

function buildDateGroup(isoDate: string): string {
  return formatDayDate(isoDate || new Date())
}


interface ContentFormModalProps {
  isOpen: boolean
  mode: "add" | "edit"
  item: ContentItem | null
  onClose: () => void
  onSave: (item: ContentItem) => void
}

function ContentFormModalContent({
  mode,
  item,
  onClose,
  onSave,
}: {
  mode: "add" | "edit"
  item: ContentItem | null
  onClose: () => void
  onSave: (item: ContentItem) => void
}) {
  const brandName = useBrandName()
  const isEdit = mode === "edit" && item !== null
  const [brandSelectOpened, setBrandSelectOpened] = React.useState(false)
  const BRANDS = useBrandCodes(brandSelectOpened)

  const [brand, setBrand] = React.useState<string>(item?.brand || BRANDS[0] || "")
  const [date, setDate] = React.useState<string>(item?.fullDate ? formatDisplayDate(item.fullDate) : "")
  const [campaign, setCampaign] = React.useState<string>(item?.campaign || "")
  const [contentPillar, setContentPillar] = React.useState<ContentPillar>(item?.contentPillar || "Selling Content")
  const [platform, setPlatform] = React.useState<ContentPlatform>(item?.platform || "TikTok")
  const [format, setFormat] = React.useState<ContentFormat>(item?.format || "Image")
  const [status, setStatus] = React.useState<ContentStatus>(item?.status || "In Plan")
  const [contentName, setContentName] = React.useState<string>(item?.contentName || "")
  const [linkToPost, setLinkToPost] = React.useState<string>(item?.linkToPost || "")
  const [remarks, setRemarks] = React.useState<string>(item?.remarks || "")
  const [hasAds, setHasAds] = React.useState<boolean>(item?.hasAds || false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const finalDate = date || getCurrentDayLabel()
    const isoDate = toIsoDate(finalDate)

    const updatedItem: ContentItem = {
      ...(item ?? {}),
      id: item?.id || `content-${Date.now()}`,
      dateGroup: buildDateGroup(isoDate),
      fullDate: isoDate,
      brand,
      campaign: campaign || "BAU (No Campaign)",
      contentPillar,
      platform,
      format,
      status,
      content: item?.content || "Content Piece 1",
      contentName,
      linkToPost,
      remarks,
      hasAds,
      resultsEndOfPeriod: item?.resultsEndOfPeriod,
      results30Days: item?.results30Days,
    }

    onSave(updatedItem)
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([brand, date, campaign, contentPillar, platform, format, status, contentName, linkToPost, remarks, hasAds], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4">
          <h3 className="text-base font-bold text-foreground">
            {isEdit ? "Edit Content" : "Add Content"}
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
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Brand & Post Date */}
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
              <label className="block text-xs font-semibold text-foreground mb-1">Post Date</label>
              <ModalDatePicker value={date} onChange={setDate} placeholder={getCurrentDayLabel()} />
            </div>
          </div>

          {/* Campaign */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Campaign</label>
            <input
              type="text"
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
              placeholder="e.g. BAU (No Campaign)"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Content Pillar & Platform */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Content Pillar</label>
              <Select
                value={contentPillar}
                onValueChange={(val) => val && setContentPillar(val as ContentPillar)}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Pillar" />
                </SelectTrigger>
                <SelectContent className="min-w-[150px]">
                  {withCurrent(PILLARS, item?.contentPillar).map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Platform</label>
              <Select
                value={platform}
                onValueChange={(val) => val && setPlatform(val as ContentPlatform)}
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

          {/* Format & Status */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Format</label>
              <Select value={format} onValueChange={(val) => val && setFormat(val as ContentFormat)}>
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Format" />
                </SelectTrigger>
                <SelectContent className="min-w-[150px]">
                  {withCurrent(FORMATS, item?.format).map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Status</label>
              <Select value={status} onValueChange={(val) => val && setStatus(val as ContentStatus)}>
                <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent className="min-w-[130px]">
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Content Name */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Content Name</label>
            <input
              type="text"
              value={contentName}
              onChange={(e) => setContentName(e.target.value)}
              placeholder="e.g. JSW1234"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Link to Post */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Link to Post</label>
            <input
              type="text"
              value={linkToPost}
              onChange={(e) => {
                // Collapse an accidental double protocol from pasting a full
                // URL right after the auto-filled "https://" prefix.
                const val = e.target.value.replace(/^https?:\/\/(?=https?:\/\/)/i, "")
                setLinkToPost(val)
              }}
              onFocus={() => {
                if (!linkToPost) setLinkToPost("https://")
              }}
              onBlur={() => {
                if (linkToPost === "https://") setLinkToPost("")
              }}
              placeholder="https://..."
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional"
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>

          {/* Ads checkbox */}
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
            <input
              type="checkbox"
              checked={hasAds}
              onChange={(e) => setHasAds(e.target.checked)}
              className="size-4 cursor-pointer accent-primary"
            />
            This is a paid/ads post
          </label>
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
              Save Content
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ContentFormModal(props: ContentFormModalProps) {
  if (!props.isOpen) return null
  return (
    <ContentFormModalContent
      key={props.item?.id ? `${props.mode}-${props.item.id}` : `open-${props.mode}`}
      mode={props.mode}
      item={props.item}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
