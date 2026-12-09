import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { Check, Columns3, RotateCcw } from "lucide-react"
import {
  CUSTOMIZABLE_COLUMNS_LEFT,
  CUSTOMIZABLE_COLUMNS_RIGHT,
  ALL_CUSTOMIZABLE_COLUMNS,
  DEFAULT_COLUMNS,
  type ColumnDefinition,
} from "../model/columns"

interface CustomizeColumnsPopoverProps {
  visibleColumnIds: string[]
  onToggleColumn: (columnId: string) => void
  onSetColumns?: (columnIds: string[]) => void
}

export function CustomizeColumnsPopover({
  visibleColumnIds,
  onToggleColumn,
  onSetColumns,
}: CustomizeColumnsPopoverProps) {
  const handleSelectAll = () => {
    if (onSetColumns) {
      if (visibleColumnIds.length === ALL_CUSTOMIZABLE_COLUMNS.length) {
        onSetColumns(DEFAULT_COLUMNS)
      } else {
        onSetColumns(ALL_CUSTOMIZABLE_COLUMNS.map((c) => c.id as string))
      }
    }
  }

  const handleReset = () => {
    if (onSetColumns) {
      onSetColumns(DEFAULT_COLUMNS)
    }
  }

  const renderColumnItem = (col: ColumnDefinition) => {
    const isChecked = visibleColumnIds.includes(col.id as string)

    return (
      <button
        key={col.id as string}
        type="button"
        onClick={() => onToggleColumn(col.id as string)}
        className={`group flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
          isChecked
            ? "bg-primary/8 text-foreground font-semibold dark:bg-primary/15"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`flex size-4.5 items-center justify-center rounded-[5px] border transition-all duration-200 ${
              isChecked
                ? "border-primary bg-primary text-primary-foreground shadow-xs scale-100"
                : "border-border/80 bg-card group-hover:border-foreground/40"
            }`}
          >
            {isChecked && <Check className="size-3 stroke-[3]" />}
          </div>
          <span className="select-none text-[12px]">{col.label}</span>
        </div>
      </button>
    )
  }

  return (
    <Popover>
      <PopoverTrigger className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground shadow-xs transition-all hover:bg-muted/50 hover:border-primary/30 active:scale-[0.98]">
        <Columns3 className="size-3.5 text-muted-foreground" />
        <span>Customize Columns</span>
        <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[10px] font-bold text-foreground">
          {visibleColumnIds.length}
        </span>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(400px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-xl ring-1 ring-border/50"
      >
        {/* Header with Title and Quick Controls */}
        <div className="flex items-center justify-between border-b border-border/70 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">
              Table Columns
            </span>
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] leading-none font-bold text-primary">
              {visibleColumnIds.length} of {ALL_CUSTOMIZABLE_COLUMNS.length} active
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onSetColumns && (
              <>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="cursor-pointer text-[11px] font-semibold text-primary hover:underline"
                >
                  {visibleColumnIds.length === ALL_CUSTOMIZABLE_COLUMNS.length
                    ? "Clear Extra"
                    : "Select All"}
                </button>
                <span className="text-border">|</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RotateCcw className="size-2.5" />
                  Reset
                </button>
              </>
            )}
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-2 gap-x-2 p-3">
          {/* Left Column Group */}
          <div className="flex flex-col gap-1">
            {CUSTOMIZABLE_COLUMNS_LEFT.map(renderColumnItem)}
          </div>

          {/* Right Column Group */}
          <div className="flex flex-col gap-1 border-l border-border/40 pl-2">
            {CUSTOMIZABLE_COLUMNS_RIGHT.map(renderColumnItem)}
          </div>
        </div>

        {/* Footer info note */}
        <div className="border-t border-border/60 bg-muted/10 px-4 py-2 text-center text-[10px] text-muted-foreground">
          Columns update dynamically in real time
        </div>
      </PopoverContent>
    </Popover>
  )
}
