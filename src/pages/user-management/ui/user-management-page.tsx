import * as React from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { Check, KeyRound, Loader2, ShieldAlert, UserX, X } from "lucide-react"
import { PageState, PageStateLayout, PageStateLink, PageStateSkeleton } from "@/shared/ui/page-state"
import { usePlayful } from "@/shared/lib/playful"
import { NoEntryGuard } from "./no-entry-guard"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Pagination } from "@/shared/ui/pagination"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { useServerPagination } from "@/shared/lib/use-server-pagination"
import {
  approveUser,
  deactivateUser,
  fetchUsers,
  nameOf,
  roleLabelOf,
  statusOf,
  resetUserPassword,
  updateUserRole,
  ROLE_LABEL,
  STAFF_ROLES,
  type AccountStatus,
  type StaffRole,
} from "@/shared/api/users"
import { TableSkeletonRows } from "@/shared/ui/table-skeleton-rows"
import { ConfirmActionModal, type PendingAction } from "./confirm-action-modal"
import { TempPasswordModal } from "./temp-password-modal"
import { TableErrorRow } from "@/shared/ui/error-state"
import { toast } from "@/shared/ui/toaster"
import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { ViewToggle } from "@/shared/ui/view-toggle"

const ADMIN_ROLE = "admin"

type StatusTab = AccountStatus | "all"
const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
]

const STATUS_PILL: Record<AccountStatus, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
}

// Labels sit in a translate-y-px span — Nunito at 11px renders a hair high
// in these buttons, same as the role select below.
const ROW_BUTTON =
  "flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"


function errorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) return "Your account doesn't have admin access to user accounts."
    const message = (error.response?.data as { message?: string } | undefined)?.message
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

/**
 * Admin-only account management — approve/reject new sign-ups, disable or
 * reactivate accounts, change a staff member's role, reset passwords.
 * Backed by jsw-sales-ops/core's /users endpoints (see shared/api/users.ts),
 * ported from the KOL project's Users & Roles page.
 */
export function UserManagementPage() {
  const { role, me } = useAuth()
  const isAdmin = role === ADMIN_ROLE
  const queryClient = useQueryClient()

  const [status, setStatus] = React.useState<StatusTab>("all")
  const { page, pageSize, setPage, setPageSize } = useServerPagination(status)

  // GET /users paginates server-side and filters by status (pending/active
  // match statusOf). It has no search or sort params, so the search box and
  // sortable headers are hidden until the backend adds them — filtering or
  // sorting just the loaded page would miss accounts on other pages.
  const queryParams = { page, limit: pageSize, status: status === "all" ? undefined : status }
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["users", queryParams],
    queryFn: () => fetchUsers(queryParams),
    enabled: isAdmin,
    placeholderData: keepPreviousData,
  })
  const accounts = data?.data ?? []

  const [pendingAction, setPendingAction] = React.useState<PendingAction | null>(null)
  const [tempPassword, setTempPassword] = React.useState<{ name: string; password: string } | null>(null)
  const [actionError, setActionError] = React.useState("")

  const mutation = useMutation({
    mutationFn: async (action: PendingAction) => {
      switch (action.kind) {
        case "approve":
        case "activate":
          return approveUser(action.user.id)
        case "reject":
        case "disable":
          return deactivateUser(action.user.id)
        case "role":
          return updateUserRole(action.user.id, action.role)
        case "reset-password": {
          const password = await resetUserPassword(action.user.id)
          setTempPassword({ name: nameOf(action.user), password })
          return null
        }
      }
    },
    onSuccess: (_result, action) => {
      const name = nameOf(action.user)
      const message: Record<PendingAction["kind"], string | null> = {
        approve: `${name} approved`,
        reject: `${name}'s sign-up rejected`,
        activate: `${name} activated`,
        disable: `${name} disabled`,
        role: action.kind === "role" ? `${name} is now ${ROLE_LABEL[action.role]}` : null,
        // The temporary-password modal already confirms this one.
        "reset-password": null,
      }
      if (message[action.kind]) toast.success(message[action.kind]!)
      setActionError("")
      setPendingAction(null)
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
    onError: (err) => setActionError(errorMessage(err, "Action failed")),
  })

  if (!isAdmin) {
    return <NoAccessState checking={role === undefined} roleLabel={me ? roleLabelOf(me) : null} />
  }

  const totalItems = data?.meta.total ?? 0

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            User Management
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Approve new sign-ups and manage account access
          </p>
          <ViewToggle value={status} onChange={setStatus} options={STATUS_TABS} className="mt-3" />
        </div>
      </div>

      {/* Accounts Table */}
      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="sticky-first-col w-full min-w-[900px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <th className="py-2.5 px-4 font-semibold">Name</th>
                <th className="py-2.5 px-4 font-semibold">Email</th>
                <th className="py-2.5 px-4 font-semibold">Role</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {isLoading ? (
                <TableSkeletonRows columns={5} rows={6} />
              ) : isError ? (
                <TableErrorRow columns={5} error={error} fallback="Failed to load accounts" onRetry={() => refetch()} />
              ) : accounts.length === 0 ? (
                <TableEmptyRow columns={5} title={status === "pending" ? "No Sign-Ups Waiting for Approval" : "No Accounts Match the Selected Filters"} />
              ) : (
                accounts.map((u, idx) => {
                  const accountStatus = statusOf(u)
                  const staffRole = STAFF_ROLES.find((r) => r === u.role)
                  // Only admin and KOL accounts are locked. Any other role that
                  // isn't one of STAFF_ROLES ("unknown", blank, the old
                  // "manager") still gets the select, flagged, so an admin can
                  // fix it — locking those would leave no way to set one here.
                  const roleEditable = u.role !== "admin" && u.role !== "kol"
                  const busy = mutation.isPending && pendingAction?.user.id === u.id
                  return (
                    <tr key={u.id} className={`border-b border-border/40 ${idx % 2 === 1 ? "bg-muted/50" : ""}`}>
                      <td className="py-2.5 px-4 font-semibold text-foreground">{nameOf(u)}</td>
                      <td className="whitespace-nowrap py-2.5 px-4 text-foreground">{u.email}</td>
                      <td className="py-2.5 px-4">
                        {roleEditable ? (
                          <Select
                            value={staffRole ?? null}
                            onValueChange={(next) =>
                              next &&
                              next !== staffRole &&
                              setPendingAction({ kind: "role", user: u, role: next as StaffRole })
                            }
                          >
                            {/* translate-y-px: Nunito at 11px still renders a hair high in
                            Chrome inside this 28px trigger, even with Rendered Fonts
                            confirming Nunito — nudged down by eye. */}
                            <SelectTrigger
                              title={staffRole ? undefined : `Current role "${u.role || "(blank)"}" isn't a known position`}
                              className={`h-7 min-w-[150px] gap-2 rounded-lg px-2.5 py-0 text-[11px] font-medium shadow-2xs *:data-[slot=select-value]:translate-y-px ${
                                staffRole
                                  ? "border-border bg-card text-foreground"
                                  : "border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                              }`}
                            >
                              <SelectValue>
                                {(val: StaffRole | null) => (val ? ROLE_LABEL[val] : "Set Role")}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent align="start" className="w-max min-w-(--anchor-width)">
                              {STAFF_ROLES.map((r) => (
                                <SelectItem key={r} value={r}>
                                  {ROLE_LABEL[r]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          // h-7 matches the role select and action buttons in
                          // the other rows, so the Admin row isn't shorter.
                          <span className="inline-flex h-7 items-center text-foreground">
                            {roleLabelOf(u)}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] leading-none font-bold capitalize ${STATUS_PILL[accountStatus]}`}
                        >
                          {accountStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        {/* Admin accounts are locked here, same as their role
                            select — no approve/reset/disable on another admin
                            (or yourself) from this page. */}
                        {u.role === ADMIN_ROLE ? (
                          <span className="inline-flex h-7 items-center text-muted-foreground">—</span>
                        ) : (
                        <div className="flex items-center gap-1.5">
                          {busy && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
                          {accountStatus === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingAction({ kind: "approve", user: u })}
                                className={`${ROW_BUTTON} border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700`}
                              >
                                <Check className="size-3.5" />
                                <span className="translate-y-px">Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingAction({ kind: "reject", user: u })}
                                className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive`}
                              >
                                <X className="size-3.5" />
                                <span className="translate-y-px">Reject</span>
                              </button>
                            </>
                          )}
                          {accountStatus === "active" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingAction({ kind: "reset-password", user: u })}
                                className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground`}
                              >
                                <KeyRound className="size-3.5" />
                                <span className="translate-y-px">Reset Password</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setPendingAction({ kind: "disable", user: u })}
                                className={`${ROW_BUTTON} border-border bg-card text-muted-foreground hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive`}
                              >
                                <UserX className="size-3.5" />
                                <span className="translate-y-px">Disable</span>
                              </button>
                            </>
                          )}
                        </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <ConfirmActionModal
        action={pendingAction}
        isSubmitting={mutation.isPending}
        error={actionError}
        onClose={() => {
          if (mutation.isPending) return
          setPendingAction(null)
          setActionError("")
        }}
        onConfirm={() => pendingAction && mutation.mutate(pendingAction)}
      />

      <TempPasswordModal
        name={tempPassword?.name ?? ""}
        password={tempPassword?.password ?? null}
        onClose={() => setTempPassword(null)}
      />
    </div>
  )
}

/**
 * What a non-admin sees instead of the table: why the page is closed, which
 * role they're signed in as, and a way back. While /me is still loading
 * (`checking`) it's a skeleton, so the page doesn't flash "no access" at an
 * admin.
 */
function NoAccessState({ checking, roleLabel }: { checking: boolean; roleLabel: string | null }) {
  const playful = usePlayful()
  return (
    <PageStateLayout title="User Management">
      {checking ? (
        <PageStateSkeleton />
      ) : (
        <PageState
          icon={ShieldAlert}
          visual={playful ? <NoEntryGuard /> : undefined}
          tone="amber"
          title="Admins Only"
          description="User accounts are managed by administrators. Ask an admin if you need an account approved, a role changed or a password reset."
        >
          {roleLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
              Signed in as
              <span className="font-semibold text-foreground">{roleLabel}</span>
            </span>
          )}
          <PageStateLink to="/marketing">Back to Dashboard</PageStateLink>
        </PageState>
      )}
    </PageStateLayout>
  )
}
