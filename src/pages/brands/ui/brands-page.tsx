import * as React from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Archive, ArchiveRestore, Pencil, Plus } from "lucide-react"
import { Pagination } from "@/shared/ui/pagination"
import { usePagination } from "@/shared/lib/use-pagination"
import { fetchBrands, createBrand, updateBrand, archiveBrand, unarchiveBrand, type BrandStatus } from "@/shared/api/brands"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import type { Brand } from "../model/types"
import { BrandFormModal } from "./brand-form-modal"
import { ArchiveBrandModal } from "./archive-brand-modal"
import { UnarchiveBrandModal } from "./unarchive-brand-modal"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useSort } from "@/shared/lib/use-sort"
import { SortableTh } from "@/shared/ui/sortable-th"
import { toast } from "@/shared/ui/toaster"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { ViewToggle } from "@/shared/ui/view-toggle"

// Labeled row buttons, same style as User Management's — an icon alone
// (especially Archive's box) didn't say what the button does. Labels sit
// in a translate-y-px span: Nunito at 11px renders a hair high.
const ROW_BUTTON =
  "flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"

// Same status-tab pattern as User Management's STATUS_TABS — "all" first
// since an archived brand used to be permanently invisible here otherwise
// (GET /brands only ever returned active ones; archiving had no way back).
type StatusTab = BrandStatus
const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
]

export function BrandsPage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = React.useState<StatusTab>("all")
  const { data: brands, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["brands", status],
    queryFn: () => fetchBrands(status),
    // Switching tab keeps the current list on screen (dimmed) until the
    // other tab's list lands.
    placeholderData: keepPreviousData,
  })

  const [isFormOpen, setIsFormOpen] = React.useState(false)
  const [editingBrand, setEditingBrand] = React.useState<Brand | null>(null)
  const [archiveTarget, setArchiveTarget] = React.useState<Brand | null>(null)
  const [unarchiveTarget, setUnarchiveTarget] = React.useState<Brand | null>(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["brands"] })

  const createMutation = useMutation({
    mutationFn: createBrand,
    onSuccess: () => {
      toast.success("Brand added")
      invalidate()
      setIsFormOpen(false)
    },
  })
  const updateMutation = useMutation({
    mutationFn: (vars: { id: number; payload: Parameters<typeof updateBrand>[1] }) =>
      updateBrand(vars.id, vars.payload),
    onSuccess: () => {
      toast.success("Brand updated")
      invalidate()
      setIsFormOpen(false)
      setEditingBrand(null)
    },
  })
  const archiveMutation = useMutation({
    mutationFn: archiveBrand,
    onSuccess: () => {
      toast.success(archiveTarget ? `${archiveTarget.name} archived` : "Brand archived")
      invalidate()
      setArchiveTarget(null)
    },
  })
  const unarchiveMutation = useMutation({
    mutationFn: unarchiveBrand,
    onSuccess: () => {
      toast.success(unarchiveTarget ? `${unarchiveTarget.name} unarchived` : "Brand unarchived")
      invalidate()
      setUnarchiveTarget(null)
    },
  })

  const handleOpenAdd = () => {
    setEditingBrand(null)
    setIsFormOpen(true)
  }
  const handleOpenEdit = (brand: Brand) => {
    setEditingBrand(brand)
    setIsFormOpen(true)
  }
  const handleCloseForm = () => {
    setIsFormOpen(false)
    setEditingBrand(null)
  }
  const handleSubmit = (payload: Parameters<typeof createBrand>[0] | Parameters<typeof updateBrand>[1]) => {
    if (editingBrand) {
      updateMutation.mutate({ id: editingBrand.id, payload })
    } else {
      createMutation.mutate(payload as Parameters<typeof createBrand>[0])
    }
  }

  const sortedBrands = React.useMemo(() => [...(brands ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [brands])
  const { sorted, sort, toggle: toggleSort } = useSort(sortedBrands, {
    name: (b) => b.name,
    status: (b) => (b.isArchived ? "Archived" : "Active"),
  })
  const { page, pageSize, paginatedItems, setPage, setPageSize } = usePagination(sorted)

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Brands
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Brands and platforms registered in the system
          </p>
          <ViewToggle value={status} onChange={setStatus} options={STATUS_TABS} className="mt-3" />
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="group/icon flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <Plus className="size-3.5 stroke-[2.5] transition-transform duration-200 group-hover/icon:rotate-90" />
          <span>Add Brand</span>
        </button>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[760px] table-fixed text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <SortableTh label="Brand" sortKey="name" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Status" sortKey="status" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className={`transition-opacity motion-reduce:transition-none ${isPlaceholderData ? "opacity-60" : ""}`}>
              {isLoading ? (
                <TableSkeletonRows columns={3} rows={6} />
              ) : isError ? (
                <TableErrorRow columns={3} error={error} fallback="Couldn't load brands" onRetry={() => refetch()} />
              ) : paginatedItems.length > 0 ? (
                paginatedItems.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-b border-border/40 transition-colors hover:bg-muted/30 ${
                      idx % 2 === 1 ? "bg-muted/50" : ""
                    }`}
                  >
                    <td className="py-2.5 px-4 font-normal text-foreground">
                      <div className="flex h-7 items-center">{row.name}</div>
                    </td>
                    <td className="py-2.5 px-4 font-normal">
                      <div className="flex h-7 items-center">
                        {row.isArchived ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                            Archived
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600">
                            Active
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex h-7 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground`}
                        >
                          <Pencil className="size-3.5" />
                          <span className="translate-y-px">Edit</span>
                        </button>
                        {row.isArchived ? (
                          <button
                            type="button"
                            onClick={() => setUnarchiveTarget(row)}
                            title="Show in brand pickers and dashboards again"
                            className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:border-emerald-600/50 hover:bg-emerald-500/10 hover:text-emerald-600`}
                          >
                            <ArchiveRestore className="size-3.5" />
                            <span className="translate-y-px">Unarchive</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(row)}
                            title="Hide from brand pickers — data is kept"
                            className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive`}
                          >
                            <Archive className="size-3.5" />
                            <span className="translate-y-px">Archive</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <TableEmptyRow columns={3} title={status === "all" ? "No Brands Yet" : `No ${status === "archived" ? "Archived" : "Active"} Brands`} />
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={sortedBrands.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <BrandFormModal
        key={editingBrand?.id ?? "add"}
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        brand={editingBrand ?? undefined}
        onSubmit={handleSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ArchiveBrandModal
        isOpen={archiveTarget !== null}
        brandName={archiveTarget?.name ?? ""}
        isSubmitting={archiveMutation.isPending}
        error={archiveMutation.error instanceof Error ? archiveMutation.error.message : ""}
        onClose={() => {
          setArchiveTarget(null)
          archiveMutation.reset()
        }}
        onConfirm={() => archiveTarget && archiveMutation.mutate(archiveTarget.id)}
      />

      <UnarchiveBrandModal
        isOpen={unarchiveTarget !== null}
        brandName={unarchiveTarget?.name ?? ""}
        isSubmitting={unarchiveMutation.isPending}
        error={unarchiveMutation.error instanceof Error ? unarchiveMutation.error.message : ""}
        onClose={() => {
          setUnarchiveTarget(null)
          unarchiveMutation.reset()
        }}
        onConfirm={() => unarchiveTarget && unarchiveMutation.mutate(unarchiveTarget.id)}
      />
    </div>
  )
}
