import { AuthPending } from "@/app/ui/auth-layout"
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"
import * as React from "react"
import { Mail, Eye, EyeOff, AlertCircle } from "lucide-react"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { isAuthConfigured } from "@/shared/lib/auth/auth-config"
import { LoginBlockedError, loginWithPasswordPKCE } from "@/shared/lib/auth/oauth-client"
import { shakeElement } from "@/shared/lib/fun"
import { PeekingMonkey } from "@/shared/ui/peeking-monkey"

export const Route = createFileRoute("/login")({
  pendingComponent: AuthPending,
  // Where RequireAuth bounced the user from, so a successful sign-in lands
  // back there instead of always on "/".
  validateSearch: (search: Record<string, unknown>): { returnTo?: string } => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  component: LoginPage,
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const BLOCKED_MESSAGE: Record<"disabled" | "pending", string> = {
  disabled: "This account has been disabled. Contact an admin for access.",
  pending: "This account is still pending approval.",
}

interface FormErrors {
  email?: string
  password?: string
}

function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "Email is required."
  if (!EMAIL_PATTERN.test(value)) return "Enter a valid email address."
  return undefined
}
function validatePassword(value: string): string | undefined {
  return value ? undefined : "Password is required."
}

function LoginPage() {
  const navigate = useNavigate()
  const { status } = useAuth()
  const { returnTo } = Route.useSearch()
  const configured = isAuthConfigured()

  const [email, setEmail] = React.useState<string>("")
  const [password, setPassword] = React.useState<string>("")
  const [showPassword, setShowPassword] = React.useState<boolean>(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [submitting, setSubmitting] = React.useState<boolean>(false)
  const [formError, setFormError] = React.useState<string>("")
  const [passwordFocused, setPasswordFocused] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  // The card shakes its head at a bad submit.
  const shakeCard = () => shakeElement(formRef.current?.closest("[data-auth-card]"))

  // An already-authenticated tab shouldn't sit on the login form.
  React.useEffect(() => {
    if (status === "authenticated") navigate({ to: "/", replace: true })
  }, [status, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const nextErrors: FormErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      shakeCard()
      return
    }

    setFormError("")
    setSubmitting(true)
    try {
      // On success this redirects the browser away to finish the PKCE
      // exchange (see loginWithPasswordPKCE) — there's nothing further to
      // do here, so `submitting` is intentionally never reset on success.
      await loginWithPasswordPKCE(email, password, returnTo)
    } catch (err) {
      shakeCard()
      setFormError(
        err instanceof LoginBlockedError
          ? BLOCKED_MESSAGE[err.reason]
          : err instanceof Error
            ? err.message
            : "Sign in failed. Please try again."
      )
      setSubmitting(false)
    }
  }

  const inputClass = (hasError?: string) =>
    `h-10 w-full rounded-xl border bg-card pr-9 pl-9 text-xs text-foreground shadow-2xs placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 ${
      hasError
        ? "border-destructive ring-1 ring-destructive/20 focus:ring-destructive"
        : "border-border focus:ring-primary"
    }`

  if (!configured) {
    return (
      <div className="mt-7 flex flex-col items-center gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">Login Isn't Set Up Yet</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Set the VITE_OAUTH_* variables in .env (see .env.example) before this page can sign
          anyone in.
        </p>
      </div>
    )
  }

  // Background, card and logo come from AuthLayout in __root.tsx.
  return (
    <>
      <p className="mt-1 mb-7 text-center text-xs text-muted-foreground">Sign in to your account</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-foreground">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
            <input
              type="email"
              placeholder="you@jswasset.com"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                const value = e.target.value
                setEmail(value)
                setErrors((prev) => ({ ...prev, email: validateEmail(value) }))
              }}
              className={inputClass(errors.email)}
            />
          </div>
          {errors.email && <p className="mt-1 text-[11px] text-destructive">{errors.email}</p>}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-xs font-semibold text-foreground">Password</label>
            {/* Forgot Password — hidden until there's a reset flow behind it
                (the button never did anything).
            <button
              type="button"
              className="cursor-pointer text-[11px] font-semibold text-primary hover:underline"
            >
              Forgot Password?
            </button>
            */}
          </div>
          <div className="relative">
            <PeekingMonkey focused={passwordFocused} revealed={showPassword} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              value={password}
              onChange={(e) => {
                const value = e.target.value
                setPassword(value)
                setErrors((prev) => ({ ...prev, password: validatePassword(value) }))
              }}
              className={inputClass(errors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              title={showPassword ? "Hide Password" : "Show Password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground/70 transition-colors hover:text-foreground"
            >
              {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] text-destructive">{errors.password}</p>
          )}
        </div>

        {formError && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-[11px] font-semibold text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span className="leading-tight">{formError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 flex h-10 cursor-pointer items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in…" : "Login"}
        </button>
      </form>

      <p className="mt-6 border-t border-border pt-5 text-center text-xs text-muted-foreground">
        New Staff?{" "}
        <Link to="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </>
  )
}
