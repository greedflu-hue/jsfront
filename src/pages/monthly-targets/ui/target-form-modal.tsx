import * as React from "react"
import { Loader2, X } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { useBrandCodes, useBrandName } from "@/shared/model/brands"
import { getTodayParts } from "@/shared/lib/date-filter"
import type { MonthlyTargetWritePayload } from "@/shared/api/monthly-targets"
import { formatPeriod, type MonthlyTarget } from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const CURRENT_YEAR = getTodayParts().year
const YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1].map(String)

/** "2026-11-01" → { month: "Nov", year: "2026" }; defaults to the current month. */
function splitPeriod(periodMonth?: string): { month: string; year: string } {
  const today = getTodayParts()
  const [y, m] = (periodMonth ?? "").split("-").map(Number)
  return {
    month: m >= 1 && m <= 12 ? MONTHS[m - 1] : MONTHS[today.month],
    year: y ? String(y) : String(today.year),
  }
}

function toPeriodMonth(month: string, year: string): string {
  return `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, "0")}-01`
}

interface TargetFormModalProps {
  isOpen: boolean
  mode: "add" | "edit"
  target: MonthlyTarget | null
  isSubmitting: boolean
  error: string
  onClose: () => void
  onSave: (payload: MonthlyTargetWritePayload) => void
}

function TargetFormModalContent({
  mode,
  target,
  isSubmitting,
  error,
  onClose,
  onSave,
}: Omit<TargetFormModalProps, "isOpen">) {
  const brandName = useBrandName()
  const isEdit = mode === "edit" && target !== null
  const initialPeriod = splitPeriod(target?.periodMonth)
  const brandOptions = useBrandCodes(true)
  // Keep a past year selectable when editing an older target.
  const yearOptions = YEARS.includes(initialPeriod.year) ? YEARS : [initialPeriod.year, ...YEARS]

  const [brand, setBrand] = React.useState<string>(target?.brand || "")
  const [periodMonth, setPeriodMonth] = React.useState<string>(initialPeriod.month)
  const [periodYear, setPeriodYear] = React.useState<string>(initialPeriod.year)
  const [onlineRevenueTarget, setOnlineRevenueTarget] = React.useState<string>(
    target?.revenueTarget?.toLocaleString() ?? ""
  )
  const [kolTarget, setKolTarget] = React.useState<string>(target?.kolCountTarget?.toString() ?? "")
  const [mktBudget, setMktBudget] = React.useState<string>(target?.mktBudgetPlanned?.toLocaleString() ?? "")
  const [formError, setFormError] = React.useState("")

  const parseNum = (v: string) => Number(v.replace(/,/g, "").trim())
  const isValidNum = (v: string) => v.trim() !== "" && Number.isFinite(parseNum(v)) && parseNum(v) >= 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!brand) return setFormError("Select a brand.")
    if (!isValidNum(onlineRevenueTarget)) return setFormError("Online revenue target must be a number.")
    if (kolTarget.trim() && !isValidNum(kolTarget)) return setFormError("KOL target must be a number.")
    if (mktBudget.trim() && !isValidNum(mktBudget)) return setFormError("MKT budget must be a number.")
    setFormError("")

    onSave({
      brand,
      periodMonth: toPeriodMonth(periodMonth, periodYear),
      revenueTarget: parseNum(onlineRevenueTarget),
      kolCountTarget: kolTarget.trim() ? parseNum(kolTarget) : null,
      mktBudgetPlanned: mktBudget.trim() ? parseNum(mktBudget) : null,
    })
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([brand, periodMonth, periodYear, onlineRevenueTarget, kolTarget, mktBudget], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4">
          <h3 className="text-base font-bold text-foreground">
            {isEdit ? `Edit Target — ${brandName(target.brand)}, ${formatPeriod(target.periodMonth)}` : "Add Target"}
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
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Brand</label>
                <Select value={brand} onValueChange={(val) => val && setBrand(val)}>
                  <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                    <SelectValue placeholder="Select Brand">{(v: string) => (v ? brandName(v) : "Select Brand")}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="min-w-[150px]">
                    {brandOptions.map((b) => (
                      <SelectItem key={b} value={b}>
                        {brandName(b)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">Period</label>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={periodMonth} onValueChange={(val) => val && setPeriodMonth(val)}>
                    <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                      <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent className="min-w-[90px]">
                      {MONTHS.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={periodYear} onValueChange={(val) => val && setPeriodYear(val)}>
                    <SelectTrigger className="w-full h-10 rounded-xl border-border bg-card px-3 text-xs text-foreground shadow-2xs">
                      <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent className="min-w-[90px]">
                      {yearOptions.map((y) => (
                        <SelectItem key={y} value={y}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Online Revenue Target (฿)
              </label>
              <input
                type="text"
                required
                value={onlineRevenueTarget}
                onChange={(e) => setOnlineRevenueTarget(e.target.value)}
                placeholder="0"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  KOL Target
                </label>
                <input
                  type="text"
                  value={kolTarget}
                  onChange={(e) => setKolTarget(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  MKT Budget (฿)
                </label>
                <input
                  type="text"
                  value={mktBudget}
                  onChange={(e) => setMktBudget(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
              </div>
            </div>
            {(formError || error) && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                {formError || error}
              </p>
            )}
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
              disabled={isSubmitting}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary disabled:opacity-70 px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {isEdit ? "Save Changes" : "Add Target"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function TargetFormModal(props: TargetFormModalProps) {
  if (!props.isOpen) return null
  return (
    <TargetFormModalContent
      key={props.target?.id ? `${props.mode}-${props.target.id}` : "add"}
      mode={props.mode}
      target={props.target}
      isSubmitting={props.isSubmitting}
      error={props.error}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
