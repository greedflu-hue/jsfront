import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { useAuth } from "./auth-context"

/**
 * Gates its children behind login. Wired into the chrome branch of
 * src/app/routes/__root.tsx — sends the user to this app's own /login form
 * whenever there's no token and real OAuth config is present (see
 * auth-config.ts / isAuthConfigured).
 *
 * Not straight to /authorize: that endpoint only auto-approves once the
 * /login form's signin call has set the Django session cookie. Without it,
 * Django bounces to its default LOGIN_URL (/accounts/login/), which the
 * shared backend doesn't serve — a 404.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status, isConfigured } = useAuth()
  const navigate = useNavigate()

  React.useEffect(() => {
    if (status === "unauthenticated" && isConfigured) {
      navigate({
        to: "/login",
        search: { returnTo: window.location.pathname },
        replace: true,
      })
    }
  }, [status, isConfigured, navigate])

  if (status !== "authenticated") {
    // Still validating the stored token (possibly refreshing it), or
    // redirecting to /login, or not configured yet — render nothing rather
    // than flashing protected content for a session that turns out dead.
    return null
  }

  return <>{children}</>
}
