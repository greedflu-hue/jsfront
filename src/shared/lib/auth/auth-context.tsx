import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { fetchMe, type MeApiModel } from "@/shared/api/me"
import { isAuthConfigured } from "./auth-config"
import { getValidAccessToken, logoutServerSession, redirectToLogin } from "./oauth-client"
import { tokenStorage } from "./token-storage"

// "checking" covers both "no verdict yet" and "currently re-validating" —
// RequireAuth renders nothing in that state (see its own comment) rather
// than flashing protected content or bouncing to login prematurely.
type AuthStatus = "checking" | "authenticated" | "unauthenticated"

interface AuthContextValue {
  status: AuthStatus
  /** True once App 1's real OAuth endpoints/client_id are set (see .env.example). */
  isConfigured: boolean
  /**
   * jsw-sales-ops's own department role (jsw-sales-ops/core's `GET /me`) —
   * not a JWT claim, so this is `null` before/outside authentication and
   * `undefined` while the fetch is still in flight. Role-gated UI (e.g.
   * User Management) should treat both of those
   * as "don't show yet" rather than assuming access.
   */
  role: string | null | undefined
  /** The signed-in user from `GET /me` — same null/undefined meaning as `role`. */
  me: MeApiModel | null | undefined
  login: (returnTo?: string) => void
  /** Revokes the session server-side (best-effort) and clears local tokens. */
  logout: () => Promise<void>
  /** Re-reads localStorage — call after /auth/callback stores a fresh token. */
  refresh: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // No token at all skips the network round-trip entirely (same gate as App
  // 1's hasStoredSession) — only a stored token needs a real check, since
  // that's the only case where a stale/dead refresh_token cookie can hide
  // behind a leftover local value. Ported from App 1's
  // getValidAccessToken/isAccessTokenExpired (src/shared/lib/oauth.ts) via
  // #/shared/lib/auth/oauth-client's getValidAccessToken: a token that
  // looks expired gets one refresh attempt against the httpOnly
  // refresh_token cookie before being trusted or rejected.
  const [status, setStatus] = React.useState<AuthStatus>(() =>
    tokenStorage.getAccessToken() ? "checking" : "unauthenticated"
  )

  React.useEffect(() => {
    if (status !== "checking") return
    let cancelled = false
    getValidAccessToken().then((token) => {
      if (!cancelled) setStatus(token ? "authenticated" : "unauthenticated")
    })
    return () => {
      cancelled = true
    }
  }, [status])

  // A freshly exchanged token (just returned by /auth/callback) doesn't
  // need re-validating — the exchange succeeding is proof enough.
  const refresh = React.useCallback(() => {
    setStatus(tokenStorage.getAccessToken() ? "authenticated" : "unauthenticated")
  }, [])

  const login = React.useCallback((returnTo?: string) => {
    void redirectToLogin(returnTo)
  }, [])

  const logout = React.useCallback(async () => {
    await logoutServerSession()
    tokenStorage.clear()
    setStatus("unauthenticated")
  }, [])

  // Fetched once per session (react-query caches it), only once a token is
  // actually confirmed valid — no point hitting /me while still "checking"
  // or once logged out.
  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: fetchMe,
    enabled: status === "authenticated",
  })
  const user = status === "authenticated" ? (me ?? undefined) : null
  const role = user === null ? null : (user?.role ?? undefined)

  const value = React.useMemo(
    () => ({ status, isConfigured: isAuthConfigured(), role, me: user, login, logout, refresh }),
    [status, role, user, login, logout, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
