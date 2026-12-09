import * as React from "react"
import { CalendarIcon, ArrowLeftRight } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
import { Calendar } from "@/shared/ui/calendar"
import { Switch } from "@/shared/ui/switch"
import { cn } from "@/shared/lib/utils"
import { formatDisplayDate, parseIsoDate, toIsoDate } from "@/shared/lib/iso-date"
import type { DateRangeFilterValue } from "@/shared/ui/date-range-filter"
import { COMPARE_MODE_OPTIONS, COMPARE_OFF, type CompareValue } from "@/shared/lib/date-compare"

interface DateRangeCompareFilterProps {
  dateRange: DateRangeFilterValue
  onDateRangeChange: (value: DateRangeFilterValue) => void
  compare: CompareValue
  onCompareChange: (value: CompareValue) => void
  /**
   * Whether Compare can be on with no primary range picked. Only the
   * Dashboard sets this — its backend treats an empty range as
   * month-to-date. Everywhere else an empty range means "all dates", which
   * has no previous period/year to compare against.
   */
  allowCompareWithoutRange?: boolean
  className?: string
  disabled?: boolean
}

/**
 * Shared date range filter with an optional Compare setting — mirrors the Google Ads/Analytics date picker, where
 * the range calendar and the Compare toggle (Previous Period / Previous
 * Year / Custom) live in the same popover instead of two separate ones.
 */
export function DateRangeCompareFilter({
  dateRange,
  onDateRangeChange,
  compare,
  onCompareChange,
  allowCompareWithoutRange = false,
  className,
  disabled,
}: DateRangeCompareFilterProps) {
  const [open, setOpen] = React.useState(false)
  const [draftRange, setDraftRange] = React.useState<DateRangeFilterValue>(dateRange)
  const [draftCompare, setDraftCompare] = React.useState<CompareValue>(compare)

  // Re-seed both drafts from the last committed values every time the
  // popover opens — backing out of an in-progress selection shouldn't leak.
  React.useEffect(() => {
    if (open) {
      setDraftRange(dateRange)
      setDraftCompare(compare)
    }
  }, [open, dateRange, compare])

  const primaryCalendarValue: DateRange | undefined = draftRange.startDate
    ? { from: parseIsoDate(draftRange.startDate), to: parseIsoDate(draftRange.endDate || draftRange.startDate) }
    : undefined

  const compareCalendarValue: DateRange | undefined = draftCompare.customStartDate
    ? {
        from: parseIsoDate(draftCompare.customStartDate),
        to: parseIsoDate(draftCompare.customEndDate || draftCompare.customStartDate),
      }
    : undefined

  const rangeLabel = !dateRange.startDate
    ? "Start Date – End Date"
    : !dateRange.endDate || dateRange.endDate === dateRange.startDate
      ? formatDisplayDate(dateRange.startDate)
      : `${formatDisplayDate(dateRange.startDate)} – ${formatDisplayDate(dateRange.endDate)}`

  const compareLabel =
    compare.mode === null
      ? null
      : compare.mode === "custom"
        ? compare.customStartDate
          ? `${formatDisplayDate(compare.customStartDate)} – ${formatDisplayDate(compare.customEndDate || compare.customStartDate)}`
          : "Custom"
        : COMPARE_MODE_OPTIONS.find((o) => o.value === compare.mode)?.label

  const canCompare = allowCompareWithoutRange || Boolean(draftRange.startDate)

  const handleToggleCompare = (enabled: boolean) => {
    setDraftCompare((d) => ({ ...d, mode: enabled ? (d.mode ?? "previous_period") : null }))
  }

  const handleApply = () => {
    onDateRangeChange({
      startDate: draftRange.startDate,
      endDate: draftRange.startDate ? draftRange.endDate || draftRange.startDate : "",
    })

    // "Custom" with no range picked yet isn't a valid committed compare —
    // fall back to off rather than applying an incomplete one.
    if (
      (draftCompare.mode === "custom" && !draftCompare.customStartDate) ||
      (!allowCompareWithoutRange && !draftRange.startDate)
    ) {
      onCompareChange(COMPARE_OFF)
    } else {
      onCompareChange(draftCompare)
    }
    setOpen(false)
  }

  const handleClear = () => {
    setDraftRange({ startDate: "", endDate: "" })
    setDraftCompare(COMPARE_OFF)
    onDateRangeChange({ startDate: "", endDate: "" })
    onCompareChange(COMPARE_OFF)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          // min-w fits a full "dd/mm/yyyy – dd/mm/yyyy" range, so switching
          // between that, a single day and "Start Date – End Date" doesn't
          // resize the button and nudge the filter controls around it;
          // shorter labels sit centered in that width.
          "flex h-9 min-w-[190px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground tabular-nums shadow-xs transition-all duration-200 hover:border-foreground/30 hover:bg-muted/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
      >
        <CalendarIcon className="size-3.5 text-muted-foreground" />
        <span>{rangeLabel}</span>
        {compareLabel && (
          <>
            <span className="h-3.5 w-px bg-border" />
            <ArrowLeftRight className="size-3.5 text-primary" />
            <span className="text-primary">vs {compareLabel}</span>
          </>
        )}
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} className="w-auto max-h-[calc(100dvh-6rem)] overflow-y-auto p-0">
        {/* Side-by-side on desktop; stacked on phones, where the two together are wider than the screen */}
        <div className="flex flex-col sm:flex-row">
          <div className="flex w-full flex-col border-b border-border/70 p-3 sm:w-[190px] sm:border-b-0 sm:border-r">
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-bold text-foreground">Compare</span>
              <Switch
                checked={canCompare && draftCompare.mode !== null}
                onCheckedChange={handleToggleCompare}
                disabled={!canCompare}
              />
            </div>

            {!canCompare && (
              <p className="text-[11px] leading-snug text-muted-foreground">
                Pick a date range first to compare it with another period.
              </p>
            )}

            {canCompare && draftCompare.mode !== null && (
              <div className="flex flex-col gap-0.5">
                {COMPARE_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraftCompare((d) => ({ ...d, mode: opt.value }))}
                    className={cn(
                      "flex h-8 cursor-pointer items-center rounded-md px-2.5 text-left text-xs font-semibold transition-colors",
                      draftCompare.mode === opt.value
                        ? "bg-primary/10 text-primary"
                        : "text-foreground hover:bg-muted/60"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <Calendar
              mode="range"
              selected={primaryCalendarValue}
              defaultMonth={primaryCalendarValue?.from}
              captionLayout="dropdown"
              onSelect={(range) =>
                setDraftRange({
                  startDate: range?.from ? toIsoDate(range.from) : "",
                  endDate: range?.to ? toIsoDate(range.to) : range?.from ? toIsoDate(range.from) : "",
                })
              }
            />

            {canCompare && draftCompare.mode === "custom" && (
              <div className="border-t border-border/70">
                <div className="px-3 pt-2 text-[11px] font-semibold text-muted-foreground">
                  Compare Range
                </div>
                <Calendar
                  mode="range"
                  selected={compareCalendarValue}
                  defaultMonth={compareCalendarValue?.from}
                  captionLayout="dropdown"
                  onSelect={(range) =>
                    setDraftCompare((d) => ({
                      ...d,
                      customStartDate: range?.from ? toIsoDate(range.from) : "",
                      customEndDate: range?.to
                        ? toIsoDate(range.to)
                        : range?.from
                          ? toIsoDate(range.from)
                          : "",
                    }))
                  }
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border/70 px-3 py-2">
          <button
            type="button"
            onClick={handleClear}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="cursor-pointer rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Apply
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
