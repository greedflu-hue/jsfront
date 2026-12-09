import * as React from "react"
import { CalendarIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
import { Calendar } from "@/shared/ui/calendar"
import { cn } from "@/shared/lib/utils"
import { formatDisplayDate, parseIsoDate, toIsoDate } from "@/shared/lib/iso-date"

export interface DateRangeFilterValue {
  /** ISO "YYYY-MM-DD", or "" when unset — no lower bound. */
  startDate: string
  /** ISO "YYYY-MM-DD", or "" when unset — no upper bound. */
  endDate: string
}

interface DateRangeFilterProps {
  startDate: string
  endDate: string
  onChange: (range: DateRangeFilterValue) => void
  className?: string
  disabled?: boolean
}

/**
 * Shared Start Date / End Date range filter used across every filter bar
 * that scopes rows by date. One popover, one calendar: picking a single
 * day and hitting Apply filters that one day (start === end) — picking
 * two days filters the range between them. Leaving it unset (Clear) means
 * no date filter is applied at all.
 */
export function DateRangeFilter({
  startDate,
  endDate,
  onChange,
  className,
  disabled,
}: DateRangeFilterProps) {
  const [open, setOpen] = React.useState(false)
  const committed: DateRange | undefined = startDate
    ? { from: parseIsoDate(startDate), to: parseIsoDate(endDate || startDate) }
    : undefined
  const [draft, setDraft] = React.useState<DateRange | undefined>(committed)

  // Re-seed the draft from the last committed value every time the
  // popover opens, so backing out of an in-progress selection (closing
  // without Apply) doesn't leak into the next time it's opened.
  React.useEffect(() => {
    if (open) setDraft(committed)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-seed on open, not on every committed-value change
  }, [open])

  const label = !startDate
    ? "Start Date – End Date"
    : !endDate || endDate === startDate
      ? formatDisplayDate(startDate)
      : `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`

  const handleApply = () => {
    if (!draft?.from) {
      onChange({ startDate: "", endDate: "" })
    } else {
      const from = toIsoDate(draft.from)
      const to = toIsoDate(draft.to ?? draft.from)
      onChange({ startDate: from, endDate: to })
    }
    setOpen(false)
  }

  const handleClear = () => {
    setDraft(undefined)
    onChange({ startDate: "", endDate: "" })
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
        <span>{label}</span>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} className="w-auto p-0">
        <Calendar
          mode="range"
          selected={draft}
          defaultMonth={draft?.from}
          captionLayout="dropdown"
          onSelect={setDraft}
        />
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
            disabled={!draft?.from}
            className="cursor-pointer rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
