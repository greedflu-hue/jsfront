import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import * as React from "react"
import { X } from "lucide-react"
import { SuccessCheck } from "@/shared/ui/success-check"
import { FinishingSignIn } from "@/app/ui/finishing-sign-in"
import { exchangeCodeForToken } from "@/shared/lib/auth/oauth-client"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { tokenStorage, pkceStorage } from "@/shared/lib/auth/token-storage"

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
  // Coming back from the IdP is a full page load, so this route's code is
  // fetched fresh — show the same "Finishing Sign-In" view meanwhile, not
  // the app-wide page skeleton (which doesn't fit in the card).
  pendingComponent: FinishingSignIn,
})

// How long the "Welcome back" screen stays up before entering the app —
// long enough for the check mark to draw and the bar to fill. Reduced
// motion skips the show and goes straight in.
const SUCCESS_HOLD_MS = 1300
const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

function AuthCallbackPage() {
  const navigate = useNavigate()
  const { refresh, me } = useAuth()
  const [error, setError] = React.useState<string | null>(null)
  const [signedIn, setSignedIn] = React.useState(false)
  // StrictMode double-invokes this effect once in dev (mount → cleanup →
  // mount) — without this guard, exchangeCodeForToken() fires twice per
  // real login, hitting App 1's /auth/o/token/ redundantly every time.
  const exchangeStarted = React.useRef(false)

  React.useEffect(() => {
    if (exchangeStarted.current) return
    exchangeStarted.current = true

    const params = new URLSearchParams(window.location.search)
    const code = params.get("code")
    const state = params.get("state")
    const idpError = params.get("error_description") || params.get("error")

    if (idpError) {
      setError(idpError)
      return
    }
    if (!code || !state) {
      setError("Missing code or state from App 1's redirect.")
      return
    }

    exchangeCodeForToken(code, state)
      .then((tokens) => {
        tokenStorage.set(tokens.access_token, tokens.expires_in, tokens.id_token)
        refresh()
        const returnTo = pkceStorage.takeReturnTo() || "/"
        if (prefersReducedMotion()) {
          navigate({ to: returnTo, replace: true })
          return
        }
        setSignedIn(true)
        window.setTimeout(() => navigate({ to: returnTo, replace: true }), SUCCESS_HOLD_MS)
      })
      .catch((err: Error) => setError(err.message))
  }, [navigate, refresh])

  const firstName = me?.firstName || me?.fullName?.split(" ")[0]

  // Rendered inside AuthLayout's card (logo + title come from there).
  if (error) {
    return (
      <div className="mt-6 flex flex-col items-center text-center animate-in fade-in duration-300 motion-reduce:animate-none">
        <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive animate-in zoom-in-50 duration-300 motion-reduce:animate-none">
          <X className="size-7 animate-head-shake motion-reduce:animate-none" strokeWidth={2.5} />
        </span>
        <p className="mt-4 text-sm font-semibold text-foreground">Sign-In Failed</p>
        <p className="mt-1 max-w-xs text-xs text-muted-foreground">{error}</p>
        <Link
          to="/login"
          className="mt-6 flex h-10 w-full items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          Back to Sign In
        </Link>
      </div>
    )
  }

  if (signedIn) {
    return (
      <div className="mt-6 flex flex-col items-center text-center">
        <SuccessCheck className="size-14" />
        <p className="mt-4 text-sm font-semibold text-foreground animate-in fade-in slide-in-from-bottom-1 duration-500 motion-reduce:animate-none">
          Welcome back
          {firstName && (
            <span className="animate-in fade-in duration-300 motion-reduce:animate-none">, {firstName}</span>
          )}
          ! <span aria-hidden="true" className="inline-block origin-[70%_70%] animate-wave motion-reduce:animate-none">👋</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground animate-in fade-in duration-500 delay-150 motion-reduce:animate-none">
          Taking you in…
        </p>
        {/* Fills over the same time we wait before redirecting. */}
        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full origin-left rounded-full bg-primary animate-fill-x motion-reduce:animate-none"
            style={{ animationDuration: `${SUCCESS_HOLD_MS}ms` }}
          />
        </div>
      </div>
    )
  }

  return <FinishingSignIn />
}
