import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { Plus, Pencil, Trash2 } from "lucide-react"
import {
  createMonthlyTarget,
  deleteMonthlyTarget,
  fetchMonthlyTargets,
  updateMonthlyTarget,
  type MonthlyTargetWritePayload,
} from "@/shared/api/monthly-targets"
import { useBrandName } from "@/shared/model/brands"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { formatPeriod, type MonthlyTarget } from "../model/types"
import { TargetFormModal } from "./target-form-modal"
import { DeleteTargetModal } from "./delete-target-modal"
import { TableErrorRow } from "@/shared/ui/error-state"
import { useSort } from "@/shared/lib/use-sort"
import { SortableTh } from "@/shared/ui/sortable-th"
import { toast } from "@/shared/ui/toaster"
import { UpdatedByCell } from "@/shared/ui/updated-by-cell"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"

function errorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(message)) return message.join(", ")
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

const baht = (v: number) => `฿${v.toLocaleString()}`

export function MonthlyTargetsPage() {
  const brandName = useBrandName()
  const queryClient = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["monthly-targets"],
    queryFn: fetchMonthlyTargets,
  })

  // Newest month first, brands A–Z within a month.
  const targets = React.useMemo(
    () =>
      [...(data ?? [])].sort(
        (a, b) => b.periodMonth.localeCompare(a.periodMonth) || a.brand.localeCompare(b.brand)
      ),
    [data]
  )
  const { sorted: sortedTargets, sort, toggle: toggleSort } = useSort(targets, {
    brand: (t) => brandName(t.brand),
    period: (t) => t.periodMonth,
    revenue: (t) => t.revenueTarget,
    kol: (t) => t.kolCountTarget,
    budget: (t) => t.mktBudgetPlanned,
  })

  const [isFormOpen, setIsFormOpen] = React.useState<boolean>(false)
  const [formMode, setFormMode] = React.useState<"add" | "edit">("add")
  const [activeTarget, setActiveTarget] = React.useState<MonthlyTarget | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<MonthlyTarget | null>(null)

  // Today's Focus reads these targets too.
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["monthly-targets"] })
    queryClient.invalidateQueries({ queryKey: ["today-focus"] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload: MonthlyTargetWritePayload) =>
      activeTarget ? updateMonthlyTarget(activeTarget.id, payload) : createMonthlyTarget(payload),
    onSuccess: () => {
      toast.success(activeTarget ? "Target updated" : "Target added")
      invalidate()
      setIsFormOpen(false)
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMonthlyTarget(id),
    onSuccess: () => {
      toast.success("Target deleted")
      invalidate()
      setDeleteTarget(null)
    },
  })

  const handleOpenAdd = () => {
    saveMutation.reset()
    setFormMode("add")
    setActiveTarget(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = (t: MonthlyTarget) => {
    saveMutation.reset()
    setFormMode("edit")
    setActiveTarget(t)
    setIsFormOpen(true)
  }

  const handleOpenDelete = (t: MonthlyTarget) => {
    deleteMutation.reset()
    setDeleteTarget(t)
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Online Monthly Targets
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Set revenue, KOL, and budget targets per brand
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="group/icon flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <Plus className="size-3.5 stroke-[2.5] transition-transform duration-200 group-hover/icon:rotate-90" />
          <span>Add Target</span>
        </button>
      </div>

      {/* Main Table Container */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[900px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                <SortableTh label="Brand" sortKey="brand" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Period" sortKey="period" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="Online Revenue Target" sortKey="revenue" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="KOL Target" sortKey="kol" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <SortableTh label="MKT Budget" sortKey="budget" sort={sort} onSort={toggleSort} className="py-2.5 px-4 font-semibold" />
                <th className="py-2.5 px-4 font-semibold">Updated By</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <TableSkeletonRows columns={7} rows={7} />
              ) : error ? (
                <TableErrorRow columns={7} error={error} fallback="Failed to load monthly targets" onRetry={() => refetch()} />
              ) : targets.length > 0 ? (
                sortedTargets.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-b border-border/40 transition-colors hover:bg-muted/30 ${
                      idx % 2 === 1 ? "bg-muted/50" : ""
                    }`}
                  >
                    <td className="py-2.5 px-4 font-normal text-foreground">{brandName(row.brand)}</td>
                    <td className="py-2.5 px-4 font-normal text-foreground">{formatPeriod(row.periodMonth)}</td>
                    <td className="py-2.5 px-4 font-normal text-foreground">{baht(row.revenueTarget)}</td>
                    <td className="py-2.5 px-4 font-normal text-foreground">{row.kolCountTarget ?? "—"}</td>
                    <td className="py-2.5 px-4 font-normal text-foreground">
                      {row.mktBudgetPlanned !== null ? baht(row.mktBudgetPlanned) : "—"}
                    </td>
                    <td className="py-2.5 px-4 font-normal text-foreground">
                      <UpdatedByCell by={row.updatedBy} at={row.updatedAt} />
                    </td>
                    <td className="py-2.5 px-4 font-normal">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          title="Edit Target"
                          className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-foreground/40 hover:bg-muted/50 hover:text-foreground"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(row)}
                          title="Delete Target"
                          className="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <TableEmptyRow columns={7} title="No Targets Set Yet" description="Add a target to track a brand's monthly revenue, KOL and budget goals." />
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <TargetFormModal
        isOpen={isFormOpen}
        mode={formMode}
        target={activeTarget}
        isSubmitting={saveMutation.isPending}
        error={saveMutation.error ? errorMessage(saveMutation.error, "Couldn't save the target") : ""}
        onClose={() => setIsFormOpen(false)}
        onSave={(payload) => saveMutation.mutate(payload)}
      />

      <DeleteTargetModal
        isOpen={deleteTarget !== null}
        label={deleteTarget ? `${brandName(deleteTarget.brand)} · ${formatPeriod(deleteTarget.periodMonth)}` : ""}
        isSubmitting={deleteMutation.isPending}
        error={deleteMutation.error ? errorMessage(deleteMutation.error, "Couldn't delete the target") : ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}
