import * as React from "react"

/**
 * Page/limit state for an endpoint that paginates server-side (see
 * shared/api/pagination.ts) — the server-side counterpart of
 * usePagination, which slices an already-fetched array instead.
 *
 * `resetKey` is anything that identifies the active filters: whenever it
 * changes, the page goes back to 1, so a narrower filter doesn't leave the
 * user on a page number past its new last page.
 */
export function useServerPagination(resetKey: unknown, initialPageSize = 20) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(initialPageSize)

  // Compared as JSON so callers can pass a fresh params object every render.
  const key = JSON.stringify(resetKey)
  const [prevKey, setPrevKey] = React.useState(key)
  if (key !== prevKey) {
    setPrevKey(key)
    setPage(1)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setPage(1)
  }

  return { page, pageSize, setPage, setPageSize: handlePageSizeChange }
}
