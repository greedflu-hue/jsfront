import { fetchWithTimeout } from "./fetch-with-timeout"

// Staff registration against the shared auth backend — ported from App 1's
// registerStaff (src/shared/lib/registration.ts). A direct browser call to
// Django, no session/PKCE involved: the account lands pending review, so
// there's no token to store on success (see RegisterResult below).
const REGISTER_STAFF_URL = import.meta.env.VITE_REGISTER_STAFF_URL ?? ""

export interface RegisterStaffInput {
  firstName: string
  lastName: string
  email: string
  position: string
  password: string
}

export interface RegisterResult {
  ok: boolean
  error?: string
}

interface RegisterErrorBody {
  error?: string
  errors?: Record<string, string>
}

export async function registerStaff(data: RegisterStaffInput): Promise<RegisterResult> {
  if (!REGISTER_STAFF_URL) {
    return { ok: false, error: "Registration isn't configured yet." }
  }

  try {
    // The backend stores one combined fullName (that's what /me returns),
    // so send it joined. firstName/lastName stay alongside — App 1 still
    // registers with those, and the register endpoint doesn't reject extra fields.
    const fullName = [data.firstName, data.lastName].filter(Boolean).join(" ")
    const response = await fetchWithTimeout(REGISTER_STAFF_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, fullName }),
    })
    if (response.ok) return { ok: true }

    const body = (await response.json().catch(() => undefined)) as RegisterErrorBody | undefined
    const message = body?.errors ? Object.values(body.errors)[0] : body?.error
    return { ok: false, error: message || "Registration failed. Please try again." }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not reach the server. Please try again.",
    }
  }
}
