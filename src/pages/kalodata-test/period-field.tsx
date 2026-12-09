import { useId } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"

const periods = [
  { value: "lastDay", label: "Last day" },
  ...[7, 30, 60, 90, 180, 365].map((days) => ({ value: `last${days}Day`, label: `Last ${days} days` })),
  { value: "month", label: "Choose month" },
  { value: "range", label: "Custom date range" },
]

export function PeriodField({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const id = useId()
  const mode = value.includes("~") ? "range" : /^\d{4}-/.test(value) || value === "" ? "month" : value
  const [start = "", end = ""] = value.split("~")
  const inputClass = "h-9 min-w-0 w-full rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-semibold">Reporting period</label>
      <Select value={mode} items={periods} disabled={disabled} onValueChange={(next) => {
        if (next) onChange(next === "range" ? "~" : next === "month" ? "" : next)
      }}>
        <SelectTrigger id={id} className="h-9 w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{periods.map((period) => <SelectItem key={period.value} value={period.value}>{period.label}</SelectItem>)}</SelectContent>
      </Select>
      {mode === "month" && <label className="block text-xs">Month
        <input type="month" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={inputClass} />
      </label>}
      {mode === "range" && <div className="grid grid-cols-2 gap-2">
        <label className="block text-xs">Start date<input type="date" value={start} disabled={disabled} onChange={(event) => onChange(`${event.target.value}~${end}`)} className={inputClass} /></label>
        <label className="block text-xs">End date<input type="date" value={end} min={start || undefined} disabled={disabled} onChange={(event) => onChange(`${start}~${event.target.value}`)} className={inputClass} /></label>
      </div>}
    </div>
  )
}
