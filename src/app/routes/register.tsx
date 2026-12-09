import { AuthPending } from "@/app/ui/auth-layout"
import { createFileRoute, Link } from "@tanstack/react-router"
import { shakeElement } from "@/shared/lib/fun"
import { PeekingMonkey } from "@/shared/ui/peeking-monkey"
import * as React from "react"
import { User, Mail, Briefcase, Eye, EyeOff, AlertCircle, ShieldCheck } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { registerStaff } from "@/shared/lib/auth/registration"
import { ROLE_LABEL, STAFF_ROLES, type StaffRole } from "@/shared/api/users"

export const Route = createFileRoute("/register")({
  pendingComponent: AuthPending,
  component: RegisterPage,
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Position options are the same role keys User Management assigns
// (STAFF_ROLES, e.g. "marketing_manager"), labeled the same way. The
// register API used to get the display label ("Marketing Manager"), which
// the backend stored as role "unknown", so a new account showed no usable
// role in User Management.

interface FormErrors {
  firstName?: string
  lastName?: string
  position?: string
  email?: string
  password?: string
  confirmPassword?: string
}

// Shared by both onChange (clears/updates a single field's error as the
// user fixes it) and onSubmit (the full pre-flight check) so the two never
// drift apart.
function validateFirstName(value: string): string | undefined {
  return value.trim() ? undefined : "First name is required."
}
function validateLastName(value: string): string | undefined {
  return value.trim() ? undefined : "Last name is required."
}
function validatePosition(value: string): string | undefined {
  return value ? undefined : "Position is required."
}
function validateEmail(value: string): string | undefined {
  if (!value.trim()) return "Email is required."
  if (!EMAIL_PATTERN.test(value)) return "Enter a valid email address."
  return undefined
}
function validatePassword(value: string): string | undefined {
  if (!value) return "Password is required."
  if (value.length < 8) return "Password must be at least 8 characters."
  return undefined
}
function validateConfirmPassword(value: string, password: string): string | undefined {
  if (!value) return "Please confirm your password."
  if (password && value !== password) return "Passwords don't match."
  return undefined
}

function RegisterPage() {
  const [firstName, setFirstName] = React.useState<string>("")
  const [lastName, setLastName] = React.useState<string>("")
  const [position, setPosition] = React.useState<string>("")
  const [email, setEmail] = React.useState<string>("")
  const [password, setPassword] = React.useState<string>("")
  const [confirmPassword, setConfirmPassword] = React.useState<string>("")
  const [showPassword, setShowPassword] = React.useState<boolean>(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState<boolean>(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [submitting, setSubmitting] = React.useState<boolean>(false)
  const [formError, setFormError] = React.useState<string>("")
  // Which password field has focus — each field's monkey covers its own eyes.
  const [focusedPassword, setFocusedPassword] = React.useState<"password" | "confirm" | null>(null)
  const formRef = React.useRef<HTMLFormElement>(null)
  // The card shakes its head at a bad submit.
  const shakeCard = () => shakeElement(formRef.current?.closest("[data-auth-card]"))
  // No auto sign-in on success — a fresh registration lands pending review
  // (same account-status gate loginWithPasswordPKCE's LoginBlockedError
  // checks), so there's nothing to log into yet.
  const [done, setDone] = React.useState<boolean>(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const nextErrors: FormErrors = {
      firstName: validateFirstName(firstName),
      lastName: validateLastName(lastName),
      position: validatePosition(position),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword: validateConfirmPassword(confirmPassword, password),
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      shakeCard()
      return
    }

    setFormError("")
    setSubmitting(true)
    const result = await registerStaff({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email,
      position,
      password,
    })
    setSubmitting(false)
    if (result.ok) setDone(true)
    else {
      shakeCard()
      setFormError(result.error || "Registration failed. Please try again.")
    }
  }

  const inputClass = (hasError?: string, withToggle?: boolean) =>
    `h-10 w-full rounded-xl border bg-card ${withToggle ? "pr-9" : "pr-3"} pl-9 text-xs text-foreground shadow-2xs placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 ${
      hasError
        ? "border-destructive ring-1 ring-destructive/20 focus:ring-destructive"
        : "border-border focus:ring-primary"
    }`

  // Background, card and logo come from AuthLayout in __root.tsx.
  return (
    <>
      <p className="mt-1 mb-7 text-center text-xs text-muted-foreground">
        {done ? "Registration submitted" : "Create a new account"}
      </p>

      {done ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3 py-2.5 text-left text-xs font-semibold text-primary">
            <ShieldCheck className="size-4 shrink-0" />
            <span>Your account was submitted and is pending admin review.</span>
          </p>
          <Link
            to="/login"
            className="flex h-10 w-full items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            Go to Sign In
          </Link>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                First Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
                <input
                  type="text"
                  placeholder="Somchai"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => {
                    const value = e.target.value
                    setFirstName(value)
                    setErrors((prev) => ({ ...prev, firstName: validateFirstName(value) }))
                  }}
                  className={inputClass(errors.firstName)}
                />
              </div>
              {errors.firstName && (
                <p className="mt-1 text-[11px] text-destructive">{errors.firstName}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Last Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
                <input
                  type="text"
                  placeholder="Jaidee"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => {
                    const value = e.target.value
                    setLastName(value)
                    setErrors((prev) => ({ ...prev, lastName: validateLastName(value) }))
                  }}
                  className={inputClass(errors.lastName)}
                />
              </div>
              {errors.lastName && (
                <p className="mt-1 text-[11px] text-destructive">{errors.lastName}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">Position</label>
            <Select
              value={position}
              onValueChange={(val) => {
                if (!val) return
                setPosition(val)
                setErrors((prev) => ({ ...prev, position: validatePosition(val) }))
              }}
            >
              <SelectTrigger
                className={`relative h-10 w-full rounded-xl border pl-9 text-xs shadow-2xs ${
                  errors.position
                    ? "border-destructive ring-1 ring-destructive/20"
                    : "border-border"
                }`}
              >
                <Briefcase className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/70" />
                {/* base-ui's SelectValue only falls back to `placeholder` when
                    no `children` render-prop is passed at all — with one, it's
                    on us to return the placeholder text ourselves for the
                    empty-value case. */}
                <SelectValue>
                  {(val: StaffRole | "") => (val ? ROLE_LABEL[val] : "Select Position")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {STAFF_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {ROLE_LABEL[role]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.position && (
              <p className="mt-1 text-[11px] text-destructive">{errors.position}</p>
            )}
          </div>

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
            {errors.email && (
              <p className="mt-1 text-[11px] text-destructive">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">Password</label>
            <div className="relative">
              <PeekingMonkey focused={focusedPassword === "password"} revealed={showPassword} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="new-password"
                onFocus={() => setFocusedPassword("password")}
                onBlur={() => setFocusedPassword(null)}
                value={password}
                onChange={(e) => {
                  const value = e.target.value
                  setPassword(value)
                  setErrors((prev) => ({
                    ...prev,
                    password: validatePassword(value),
                    // Re-check confirmPassword too: fixing password can
                    // just as easily fix or break the "match" comparison.
                    confirmPassword: confirmPassword
                      ? validateConfirmPassword(confirmPassword, value)
                      : prev.confirmPassword,
                  }))
                }}
                className={inputClass(errors.password, true)}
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

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Confirm Password
            </label>
            <div className="relative">
              <PeekingMonkey focused={focusedPassword === "confirm"} revealed={showConfirmPassword} />
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="new-password"
                onFocus={() => setFocusedPassword("confirm")}
                onBlur={() => setFocusedPassword(null)}
                value={confirmPassword}
                onChange={(e) => {
                  const value = e.target.value
                  setConfirmPassword(value)
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword: validateConfirmPassword(value, password),
                  }))
                }}
                className={inputClass(errors.confirmPassword, true)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                title={showConfirmPassword ? "Hide Password" : "Show Password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground/70 transition-colors hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <Eye className="size-4" />
                ) : (
                  <EyeOff className="size-4" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-[11px] text-destructive">{errors.confirmPassword}</p>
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
            {submitting ? "Submitting…" : "Register"}
          </button>

          <p className="mt-1 border-t border-border pt-5 text-center text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </>
  )
}
