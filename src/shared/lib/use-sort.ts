import * as React from "react"

export type SortDir = "asc" | "desc"
export interface SortState<K extends string> {
  key: K
  dir: SortDir
  /** Already flipped from its first direction — the next click clears it. */
  flipped: boolean
}

type SortValue = string | number | null | undefined
export type SortAccessors<T, K extends string> = Record<K, (item: T) => SortValue>

/**
 * Click-to-sort for a table's rows. Clicking a column cycles through
 * first direction → flipped → off (back to the page's own order). The
 * first click goes high-to-low for number columns and A-to-Z for text.
 * Blank values always sink to the bottom, whichever way it's sorted.
 * Sort before paginating, so the order spans every page.
 */
export function useSort<T, K extends string>(items: T[], accessors: SortAccessors<T, K>) {
  const [sort, setSort] = React.useState<SortState<K> | null>(null)
  const accessorsRef = React.useRef(accessors)
  accessorsRef.current = accessors

  const sorted = React.useMemo(() => {
    if (!sort) return items
    const get = accessorsRef.current[sort.key]
    const sign = sort.dir === "asc" ? 1 : -1
    return [...items].sort((a, b) => {
      const va = get(a)
      const vb = get(b)
      const aBlank = va === null || va === undefined || va === ""
      const bBlank = vb === null || vb === undefined || vb === ""
      if (aBlank || bBlank) return aBlank === bBlank ? 0 : aBlank ? 1 : -1
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * sign
      return String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: "base" }) * sign
    })
  }, [items, sort])

  const toggle = (key: K) => {
    setSort((prev) => {
      // A different column: start it in its natural direction.
      if (prev?.key !== key) {
        const sample = items.map(accessorsRef.current[key]).find((v) => v !== null && v !== undefined && v !== "")
        return { key, dir: typeof sample === "number" ? "desc" : "asc", flipped: false }
      }
      // Same column: flip once, then clear back to the default order.
      return prev.flipped ? null : { key, dir: prev.dir === "asc" ? "desc" : "asc", flipped: true }
    })
  }

  return { sorted, sort, toggle }
}
