import * as React from "react"
import { Skeleton } from "./skeleton"
import { SlowLoadingQuip } from "./slow-loading-quip"

// Bar widths cycled across the data columns so the placeholder reads like
// real, uneven cell content rather than a uniform grid.
const CELL_WIDTHS = ["w-20", "w-16", "w-28", "w-14", "w-24", "w-12"]

interface TableSkeletonRowsProps {
  /** Total column count, Actions included — the last cell renders as an icon button. */
  columns: number
  /** False for tables without an Actions column, so the last cell is a text bar too. */
  actionColumn?: boolean
  /** Data rows per group (or in total, without groups). */
  rows?: number
  /** Group header rows (date or brand bands), each followed by `rows` data rows. 0 = flat table. */
  groups?: number
  /** Extra classes for the group header row, to match the page's real band. */
  groupClassName?: string
}

/**
 * Loading placeholder for a page table's <tbody>, shaped like the real
 * rows (optional group bands + striped data rows) so nothing jumps when
 * the fetched data lands.
 */
export function TableSkeletonRows({
  columns,
  actionColumn = true,
  rows = 3,
  groups = 0,
  groupClassName = "border-y border-border/70 bg-muted/30",
}: TableSkeletonRowsProps) {
  const dataRows = (key: React.Key) =>
    Array.from({ length: rows }, (_, rowIdx) => (
      <tr key={`${key}-${rowIdx}`} className={rowIdx % 2 === 1 ? "bg-muted/50" : ""}>
        {Array.from({ length: columns }, (_, colIdx) => (
          <td key={colIdx} className="py-2.5 px-4">
            {actionColumn && colIdx === columns - 1 ? (
              <Skeleton className="size-7 rounded-lg" />
            ) : (
              <Skeleton className={`h-3.5 ${CELL_WIDTHS[(colIdx + rowIdx) % CELL_WIDTHS.length]}`} />
            )}
          </td>
        ))}
      </tr>
    ))

  // Empty until the load has taken 2 s — see SlowLoadingQuip.
  const quipRow = (
    <tr className="hover:bg-transparent">
      <td colSpan={columns} className="p-0 text-center">
        <SlowLoadingQuip className="table-empty block py-2" />
      </td>
    </tr>
  )

  if (groups === 0)
    return (
      <>
        {dataRows("flat")}
        {quipRow}
      </>
    )

  return (
    <>
      {Array.from({ length: groups }, (_, groupIdx) => (
        <React.Fragment key={groupIdx}>
          <tr className={groupClassName}>
            <td colSpan={columns} className="py-2.5 px-4">
              <Skeleton className="h-3.5 w-40" />
            </td>
          </tr>
          {dataRows(groupIdx)}
        </React.Fragment>
      ))}
      {quipRow}
    </>
  )
}
