import { fetchWithTimeout } from "./fetch-with-timeout"
import { getValidAccessToken } from "./oauth-client"

// Self-service password change on the shared Django auth backend (same
// service as login/register, not jsw-sales-ops/core). It authenticates
// with the opaque access_token — the id_token core uses is rejected here
// ("Invalid token").
const CHANGE_PASSWORD_URL = import.meta.env.VITE_CHANGE_PASSWORD_URL ?? ""

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

interface AuthErrorBody {
  error?: string
  detail?: string
  errors?: Record<string, string | string[]>
}

/** Resolves on success; throws an Error carrying the backend's message otherwise. */
export async function changeOwnPassword(input: ChangePasswordInput): Promise<void> {
  if (!CHANGE_PASSWORD_URL) throw new Error("Password change isn't configured yet.")

  const token = await getValidAccessToken()
  const response = await fetchWithTimeout(CHANGE_PASSWORD_URL, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  })
  if (response.ok) return

  // Django's shape: {"errors": {field: message}} for validation (e.g.
  // currentPassword: "Incorrect password"), {"detail": ...} for auth.
  const body = (await response.json().catch(() => undefined)) as AuthErrorBody | undefined
  const first = body?.errors ? Object.values(body.errors)[0] : undefined
  const message = (Array.isArray(first) ? first[0] : first) ?? body?.error ?? body?.detail
  throw new Error(message || "Couldn't update your password. Please try again.")
}
