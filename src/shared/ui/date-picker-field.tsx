import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover"
import { Calendar } from "@/shared/ui/calendar"
import { cn } from "@/shared/lib/utils"

function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

interface DatePickerFieldProps {
  /** "YYYY-MM-DD", or "" for no date selected */
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
}

export function DatePickerField({
  value,
  onChange,
  disabled,
  className,
}: DatePickerFieldProps) {
  const [open, setOpen] = React.useState(false)
  const selectedDate = parseIsoDate(value)

  const formatted = selectedDate
    ? selectedDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : ""

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger
        disabled={disabled}
        className={cn(
          "relative flex h-10 w-full cursor-pointer items-center rounded-xl border border-border/80 bg-card px-3.5 text-xs font-semibold text-foreground shadow-2xs transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-muted/30",
          className
        )}
      >
        <span className="flex-1 text-left">
          {formatted || <span className="text-muted-foreground">Select Date</span>}
        </span>
        <CalendarIcon className="pointer-events-none size-4 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" sideOffset={8} className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          captionLayout="dropdown"
          onSelect={(date) => {
            if (!date) return
            onChange(toIsoDate(date))
            setOpen(false)
          }}
        />
        <div className="flex items-center justify-between border-t border-border/70 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              onChange("")
              setOpen(false)
            }}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              onChange(toIsoDate(new Date()))
              setOpen(false)
            }}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
