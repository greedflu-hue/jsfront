import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

// Mutation endpoints ported from the KOL project (jsw-tool-frontend's
// src/widgets/users/api/users.ts, contract in its docs/api/users.md) —
// same paths and payloads minus KOL's /core/api/v1 prefix, against
// jsw-sales-ops/core (VITE_API_BASE_URL). Admin-only. As of 2026-10-01
// only GET /users exists there; the PATCH/POST routes still 404.

export type AccountStatus = "pending" | "active"

// Role keys as GET /users sends them and PATCH /users/:id takes them
// (lowercase, like the sidebar's department codes). "admin" and "marketing"
// are seen live; the backend validates role only as a non-empty string, so
// the rest follow the same convention rather than a confirmed enum.
//
// STAFF_ROLES is what an admin can assign — the same positions the Register
// page offers. Admin and KOL aren't assignable from here: an admin account
// shows its role as plain text instead of a select.
export const STAFF_ROLES = [
  "marketing",
  "marketing_manager",
  "director",
  "accounting",
  "fda",
  "import",
  "sales",
  "bd",
  "hr",
  "operations",
  "warehouse",
] as const

export type StaffRole = (typeof STAFF_ROLES)[number]
export type AccountRole = StaffRole | "admin" | "kol"

export const ROLE_LABEL: Record<AccountRole, string> = {
  marketing: "Marketing",
  marketing_manager: "Marketing Manager",
  director: "Director",
  accounting: "Accounting",
  fda: "FDA",
  import: "Import",
  sales: "Sales",
  bd: "Business Development",
  hr: "Human Resources",
  operations: "Operations",
  warehouse: "Warehouse",
  admin: "Administrator",
  kol: "KOL",
}

/**
 * One row of jsw-sales-ops/core's GET /users — confirmed live 2026-10-01
 * (a bare array, no pagination envelope). Leaner than the KOL backend's
 * UserAccount: one `fullName`, `role` as a plain key, and `isActive`
 * instead of a pending/active/inactive status, with no createdAt.
 */
export interface UserAccount {
  id: string
  email: string
  fullName: string
  role: string
  isActive: boolean
}

/** Display name, falling back to the email when fullName is blank. */
export function nameOf(u: UserAccount): string {
  return u.fullName?.trim() || u.email || u.id
}

/**
 * `isActive: false` can't tell a fresh sign-up from a disabled account, so
 * both read as pending — Approve (PATCH …/approve) activates either way.
 */
export function statusOf(u: UserAccount): AccountStatus {
  return u.isActive ? "active" : "pending"
}

export function roleLabelOf(u: Pick<UserAccount, "role">): string {
  return ROLE_LABEL[u.role as AccountRole] ?? u.role ?? "—"
}

// Paginated server-side — see pagination.ts. `status` is the only filter
// the endpoint takes (no search).
export async function fetchUsers(params?: PaginationParams & { status?: string }): Promise<Paginated<UserAccount>> {
  const { data } = await axiosInstance.get<Paginated<UserAccount>>("/users", { params })
  return data
}

/** Approve a pending registration, or reactivate an inactive account → `active`. */
export async function approveUser(id: string): Promise<void> {
  await axiosInstance.patch(`/users/${id}/approve`)
}

/** Reject a pending registration, or disable an active account → `inactive` (kept, not deleted). */
export async function deactivateUser(id: string): Promise<void> {
  await axiosInstance.patch(`/users/${id}/deactivate`)
}

// jsw-sales-ops/core takes the role key as a string — the KOL backend's
// numeric { roleId } 400s here with "property roleId should not exist".
export async function updateUserRole(id: string, role: StaffRole): Promise<void> {
  await axiosInstance.patch(`/users/${id}`, { role })
}

/** Issues a one-time temporary password — the plaintext is only ever returned this once. */
export async function resetUserPassword(id: string): Promise<string> {
  const { data } = await axiosInstance.post<{ temporaryPassword: string }>(
    `/users/${id}/reset-password`,
  )
  return data.temporaryPassword
}
