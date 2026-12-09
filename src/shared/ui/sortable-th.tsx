import * as React from "react"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"
import type { SortState } from "@/shared/lib/use-sort"

/** A table header cell that sorts its column on click (see useSort). */
export function SortableTh<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  className = "",
}: {
  label: React.ReactNode
  sortKey: K
  sort: SortState<K> | null
  onSort: (key: K) => void
  className?: string
}) {
  const active = sort?.key === sortKey
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
  return (
    <th
      className={className}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`group/sort inline-flex cursor-pointer items-center gap-1 uppercase tracking-wider transition-colors hover:text-foreground ${
          active ? "text-foreground" : ""
        }`}
      >
        {label}
        <Icon
          className={`size-3 shrink-0 transition-opacity ${
            active ? "opacity-100" : "opacity-0 group-hover/sort:opacity-60"
          }`}
        />
      </button>
    </th>
  )
}
