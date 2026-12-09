import { cn } from "@/shared/lib/utils"

const DEFAULT_PAGE_SIZES = [20, 50, 100]

interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  pageSizeOptions?: number[]
  /** What one "item" is, when it isn't a row — e.g. Daily Sales pages by day. */
  pageSizeLabel?: string
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  pageSizeLabel = "Per Page",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border/80 px-4 py-3 text-xs">
      {/* Per page selector */}
      <div className="flex items-center gap-2">
        <span className="font-medium text-muted-foreground">{pageSizeLabel}</span>
        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5">
          {pageSizeOptions.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onPageSizeChange(size)}
              className={cn(
                "flex h-6 min-w-7 cursor-pointer items-center justify-center rounded-md px-2 font-semibold transition-colors",
                size === pageSize
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Prev / Page x of y / Next */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="flex h-7 cursor-pointer items-center justify-center rounded-md border border-border bg-muted/40 px-3 font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-muted/40"
        >
          Prev
        </button>
        <span className="px-1 font-medium text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="flex h-7 cursor-pointer items-center justify-center rounded-md border border-border bg-muted/40 px-3 font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-muted/40"
        >
          Next
        </button>
      </div>
    </div>
  )
}
