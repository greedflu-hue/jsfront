import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"))
const MINUTES = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"))

interface TimePickerProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/**
 * Hour + Minute dropdowns (minute-level precision) standing in for a
 * single "Time Slot" field — pick, don't type. Value is a plain "HH:MM"
 * 24-hour string, or "" when unset.
 */
export function TimePicker({ value, onChange, disabled }: TimePickerProps) {
  const [hour, minute] = value ? value.split(":") : ["", ""]

  const handleHourChange = (h: string) => onChange(`${h}:${minute || "00"}`)
  const handleMinuteChange = (m: string) => onChange(`${hour || "00"}:${m}`)

  return (
    <div className="flex w-fit items-center gap-1 rounded-xl border border-border bg-card px-2 shadow-2xs">
      <Select value={hour} onValueChange={(val) => val && handleHourChange(val)} disabled={disabled}>
        <SelectTrigger className="h-10 w-16 justify-center gap-1 rounded-none border-none bg-transparent px-1 text-xs text-foreground shadow-none">
          <SelectValue placeholder="HH" />
        </SelectTrigger>
        <SelectContent className="max-h-56 min-w-[70px]">
          {HOURS.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <span className="text-sm font-bold text-muted-foreground">:</span>

      <Select value={minute} onValueChange={(val) => val && handleMinuteChange(val)} disabled={disabled}>
        <SelectTrigger className="h-10 w-16 justify-center gap-1 rounded-none border-none bg-transparent px-1 text-xs text-foreground shadow-none">
          <SelectValue placeholder="MM" />
        </SelectTrigger>
        <SelectContent className="max-h-56 min-w-[70px]">
          {MINUTES.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
