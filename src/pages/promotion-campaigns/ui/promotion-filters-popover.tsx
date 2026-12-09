import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { ListFilter, RotateCcw } from "lucide-react"

const PLATFORM_OPTIONS = ["All", "Shopee", "TikTok", "Lazada"]
const PROMO_TYPE_OPTIONS = ["All", "Voucher", "Promotion of the Day"]
const STATUS_OPTIONS = ["All", "Active", "Ended"]

export interface PromotionFiltersState {
  platform: string
  promoType: string
  status: string
}

interface PromotionFiltersPopoverProps {
  filters: PromotionFiltersState
  onChange: (filters: PromotionFiltersState) => void
}

const DEFAULT_FILTERS: PromotionFiltersState = {
  platform: "All",
  promoType: "All",
  status: "All",
}

function FilterRow({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (val: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground">{label}</label>
      <Select value={value} onValueChange={(val) => val && onChange(val)}>
        <SelectTrigger className="h-9 w-full gap-2 rounded-lg border-border bg-card px-3 text-xs font-medium text-foreground shadow-2xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="min-w-[180px]">
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function PromotionFiltersPopover({ filters, onChange }: PromotionFiltersPopoverProps) {
  const activeCount = Object.values(filters).filter((v) => v !== "All").length

  const handleReset = () => onChange(DEFAULT_FILTERS)

  return (
    <Popover>
      <PopoverTrigger className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground shadow-xs transition-all hover:bg-muted/50 hover:border-primary/30 active:scale-[0.98]">
        <ListFilter className="size-3.5 text-muted-foreground" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
            {activeCount}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[260px] overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-xl ring-1 ring-border/50"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/70 bg-muted/20 px-4 py-3">
          <span className="text-xs font-bold text-foreground">Filters</span>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="size-2.5" />
              Reset
            </button>
          )}
        </div>

        {/* Filter Fields */}
        <div className="flex flex-col gap-3 p-4">
          <FilterRow
            label="Platform"
            value={filters.platform}
            options={PLATFORM_OPTIONS}
            onChange={(val) => onChange({ ...filters, platform: val })}
          />
          <FilterRow
            label="Promo Type"
            value={filters.promoType}
            options={PROMO_TYPE_OPTIONS}
            onChange={(val) => onChange({ ...filters, promoType: val })}
          />
          <FilterRow
            label="Status"
            value={filters.status}
            options={STATUS_OPTIONS}
            onChange={(val) => onChange({ ...filters, status: val })}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
