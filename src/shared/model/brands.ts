import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { fetchBrands } from "@/shared/api/brands"

/**
 * Live brand codes from GET /brands (archived brands excluded — they
 * shouldn't be offered for new filtering or entry). Shares the same
 * `["brands"]` query as the Brands management page, so this doesn't
 * cause an extra request on pages that already fetch it.
 *
 * `enabled` gates the actual fetch — pass whether the brand dropdown is
 * open (or has ever been opened) so this doesn't fire on every page
 * load, only once the user is actually about to pick a brand. Returns
 * [] before that (or while loading) — callers building a
 * `["All", ...codes]`-style option list just get "All" alone until
 * then.
 */
export function useBrandCodes(enabled: boolean): string[] {
  const { data } = useQuery({ queryKey: ["brands"], queryFn: () => fetchBrands(), enabled })
  return (data ?? []).filter((b) => !b.isArchived).map((b) => b.code)
}

/**
 * Brand.code → Brand.name lookup, for showing a brand wherever an API hands
 * back its code (rows, filters, chart titles). Codes stay the values that
 * go into query params and selects; only what's shown changes.
 *
 * Reads GET /brands?status=all so archived brands still get their name on
 * older rows — the same query the Brands page's "All" tab uses. Falls back
 * to the code itself while loading and for any code it doesn't know.
 */
export function useBrandName(): (code: string) => string {
  const { data } = useQuery({ queryKey: ["brands", "all"], queryFn: () => fetchBrands("all") })
  const names = React.useMemo(() => new Map((data ?? []).map((b) => [b.code, b.name])), [data])
  return React.useCallback((code: string) => names.get(code) ?? code, [names])
}
