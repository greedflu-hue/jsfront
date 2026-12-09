import * as React from "react"

export function usePagination<T>(items: T[], initialPageSize = 20) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(initialPageSize)

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const page_ = Math.min(page, totalPages)

  // Reset to page 1 whenever the underlying item count changes (e.g. filters
  // applied) so the user isn't stranded on a now-empty page.
  React.useEffect(() => {
    setPage(1)
  }, [items.length])

  const paginatedItems = React.useMemo(() => {
    const start = (page_ - 1) * pageSize
    return items.slice(start, start + pageSize)
  }, [items, page_, pageSize])

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setPage(1)
  }

  return {
    page: page_,
    pageSize,
    totalPages,
    paginatedItems,
    setPage,
    setPageSize: handlePageSizeChange,
  }
}
