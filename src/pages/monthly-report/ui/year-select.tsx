import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { recentYears } from "../model/months"

const OPTIONS = recentYears()

/** Picks the calendar year the report covers (Jan–Dec). */
export function YearSelect({ value, onChange }: { value: string; onChange: (year: string) => void }) {
  return (
    <Select value={value} onValueChange={(val) => val && onChange(val)}>
      <SelectTrigger className="h-9 min-w-[100px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
        <SelectValue>{(val: string) => <span className="translate-y-px">Year: {val}</span>}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end" className="min-w-[100px]">
        {OPTIONS.map((y) => (
          <SelectItem key={y} value={y}>
            {y}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
