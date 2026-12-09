import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { AlarmClock, Building2, Eye, EyeOff, KeyRound, Languages, Loader2, Lock, Mail, Pencil, ShieldCheck, Sparkles, UserRound, type LucideIcon } from "lucide-react"
import { UserAvatar } from "@/shared/ui/user-avatar"
import { Skeleton } from "@/shared/ui/skeleton"
import { toast } from "@/shared/ui/toaster"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { ROLE_LABEL, roleLabelOf, type AccountRole } from "@/shared/api/users"
import { updateMe, type MeApiModel } from "@/shared/api/me"
import { changeOwnPassword } from "@/shared/lib/auth/change-password"
import { AutoHeight } from "@/shared/ui/auto-height"
import { Switch } from "@/shared/ui/switch"
import { setFunLang, setPlayful, useFunLang, usePlayful, type FunLang } from "@/shared/lib/playful"
import { ViewToggle } from "@/shared/ui/view-toggle"
import { TimePicker } from "@/shared/ui/time-picker"
import { tf } from "@/shared/lib/playful"
import { burstConfetti } from "@/shared/lib/fun"
import { nudgeAt } from "@/shared/lib/workday-nudge-copy"

// /me's department comes back as the same lowercase key as the role,
// labelled with ROLE_LABEL (unknown keys title-cased as a last resort).
// Read-only here, like Email — only an administrator can change it.
const departmentLabel = (code: string) =>
  ROLE_LABEL[code as AccountRole] ?? code.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

// /me sends firstName/lastName now; older accounts (or an older backend)
// may only have fullName, so fall back to splitting it at the first space.
const nameParts = (me: Pick<MeApiModel, "fullName" | "firstName" | "lastName">) =>
  me.firstName !== undefined || me.lastName !== undefined
    ? { first: me.firstName ?? "", last: me.lastName ?? "" }
    : splitName(me.fullName)

const splitName = (fullName: string) => {
  const trimmed = fullName.trim()
  const i = trimmed.indexOf(" ")
  return i === -1
    ? { first: trimmed, last: "" }
    : { first: trimmed.slice(0, i), last: trimmed.slice(i + 1).trim() }
}

const NAME_INPUT =
  "h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"

function SectionCard({
  title,
  action,
  children,
  footer,
}: {
  title: string
  /** Small control on the title row (e.g. Basic Info's Edit button). */
  action?: React.ReactNode
  children: React.ReactNode
  /** The card's own action row (e.g. its submit button), kept inside the card so it's clear what it saves. */
  footer?: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      {/* Grows/shrinks smoothly when the card switches between view and edit. */}
      <AutoHeight>
        <div className="space-y-3.5 p-5">
          <div className="flex min-h-7 items-center justify-between gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {title}
            </h3>
            {action}
          </div>
          {children}
        </div>
        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-border/70 bg-muted/10 px-5 py-3 animate-in fade-in duration-300 motion-reduce:animate-none">
            {footer}
          </div>
        )}
      </AutoHeight>
    </div>
  )
}

/**
 * One Basic Info line: icon tile, small label, value. `children` replaces
 * the value (Full Name's input while editing) so the row keeps its place
 * and the card doesn't jump between modes. `locked` marks fields only an
 * administrator can change.
 */
function InfoRow({
  icon: Icon,
  label,
  value,
  locked,
  lockedHint,
  children,
}: {
  icon: LucideIcon
  /** Omitted when `children` carries its own labels (the First / Last Name inputs). */
  label?: string
  value?: string
  locked?: boolean
  lockedHint?: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        {label && <div className="text-[11px] font-medium text-muted-foreground">{label}</div>}
        {children || (
          <div className="truncate text-sm font-semibold text-foreground">{value || "—"}</div>
        )}
      </div>
      {locked && (
        <span title={lockedHint} className="shrink-0 text-muted-foreground/60">
          <Lock className="size-3.5" />
          <span className="sr-only">{lockedHint}</span>
        </span>
      )}
    </div>
  )
}

/** Password input with the same show/hide eye toggle as the Login and Register pages. */
function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
  /** Inline message under the field; also turns the border red, same as Register. */
  error?: string
}) {
  const [show, setShow] = React.useState(false)
  return (
    <div>
      <label className="block text-xs font-semibold text-foreground mb-1">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={`w-full h-10 rounded-xl border bg-card pr-9 pl-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 shadow-2xs ${
            error
              ? "border-destructive ring-1 ring-destructive/20 focus:ring-destructive"
              : "border-border focus:ring-primary"
          }`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          title={show ? "Hide Password" : "Show Password"}
          aria-label={show ? "Hide Password" : "Show Password"}
          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted-foreground/70 transition-colors hover:text-foreground"
        >
          {show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
    </div>
  )
}

export function ProfilePage() {
  const { me } = useAuth()
  if (!me) {
    return <ProfileSkeleton />
  }
  // Keyed so the form re-seeds if a different account's /me lands.
  return <ProfileContent key={me.email} me={me} />
}

// Nest validation errors come back as {message: string | string[]}.
function apiErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    const message = (err.response?.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(message) && message.length) return message[0]
    if (typeof message === "string" && message) return message
  }
  return err instanceof Error && err.message ? err.message : fallback
}

// Save → PATCH /me (jsw-sales-ops/core); Update Password → the auth
// backend's change-password endpoint (see shared/lib/auth/change-password.ts).
function ProfileContent({ me }: { me: MeApiModel }) {
  const isAdmin = me.role === "admin"
  const queryClient = useQueryClient()
  // Basic Info starts read-only, same as Security: the name only becomes
  // First Name / Last Name inputs after pressing Edit. savedName (from
  // /me) is what's shown everywhere else; draftFirst / draftLast are the
  // in-progress edit, so Cancel can throw it away.
  const [isEditingInfo, setIsEditingInfo] = React.useState<boolean>(false)
  const savedName = me.fullName
  const [draftFirst, setDraftFirst] = React.useState<string>(() => nameParts(me).first)
  const [draftLast, setDraftLast] = React.useState<string>(() => nameParts(me).last)
  const [infoError, setInfoError] = React.useState<string>("")
  const saved = nameParts(me)
  const nameUnchanged =
    (draftFirst.trim() === saved.first && draftLast.trim() === saved.last) ||
    // PATCH /me rejects an empty first or last name (1–255 chars each).
    draftFirst.trim() === "" ||
    draftLast.trim() === ""

  // On success the response is the updated /me, written straight into the
  // ["me"] cache so the identity header, topbar and this card all show the
  // new name without a refetch.
  const saveInfo = useMutation({
    mutationFn: updateMe,
    onSuccess: (updated) => {
      if (updated && typeof updated === "object" && "fullName" in updated) {
        queryClient.setQueryData<MeApiModel>(["me"], (prev) => ({ ...prev, ...updated }))
      } else {
        queryClient.invalidateQueries({ queryKey: ["me"] })
      }
      setInfoError("")
      setIsEditingInfo(false)
      toast.success("Name updated")
    },
    onError: (err) => setInfoError(apiErrorMessage(err, "Couldn't save your name. Please try again.")),
  })

  const [currentPassword, setCurrentPassword] = React.useState<string>("")
  const [newPassword, setNewPassword] = React.useState<string>("")
  const [confirmPassword, setConfirmPassword] = React.useState<string>("")
  const [passwordError, setPasswordError] = React.useState<string>("")
  // Security starts collapsed — the three fields only open after pressing
  // Change Password, and close again on Cancel or a successful update.
  const [isEditingPassword, setIsEditingPassword] = React.useState<boolean>(false)

  // Preferences card is hidden for now (see the commented-out block below) —
  // re-enable these with it.
  // const [emailNotifications, setEmailNotifications] = React.useState<boolean>(true)
  // const [weeklySummary, setWeeklySummary] = React.useState<boolean>(true)

  // Live, like Register: shows as soon as Confirm has something typed, and
  // re-checks when New Password changes too (it's derived, not stored).
  const confirmMismatch = confirmPassword !== "" && confirmPassword !== newPassword

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault()
    if (nameUnchanged || saveInfo.isPending) return
    saveInfo.mutate({ firstName: draftFirst.trim(), lastName: draftLast.trim() })
  }

  const cancelEditInfo = () => {
    setDraftFirst(saved.first)
    setDraftLast(saved.last)
    setInfoError("")
    setIsEditingInfo(false)
  }

  const changePassword = useMutation({
    mutationFn: changeOwnPassword,
    onSuccess: () => {
      resetPasswordForm()
      toast.success("Password updated")
    },
    onError: (err) => setPasswordError(err instanceof Error ? err.message : "Couldn't update your password."),
  })

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Fill in all three fields.")
      return
    }
    // Mismatch already shows inline under Confirm New Password.
    if (newPassword !== confirmPassword) {
      setPasswordError("")
      return
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.")
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError("New password must be different from your current one.")
      return
    }

    setPasswordError("")
    changePassword.mutate({ currentPassword, newPassword })
  }

  const resetPasswordForm = () => {
    setPasswordError("")
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    setIsEditingPassword(false)
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
          Profile
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your account details and preferences
        </p>
      </div>

      {/* Identity Header */}
      <div className="flex items-center gap-4 rounded-xl border border-border/80 bg-card p-5 shadow-xs">
        <UserAvatar identity={me.email} className="size-16" />
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-lg font-bold text-foreground">{savedName}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
              <ShieldCheck className="size-3" />
              {roleLabelOf(me)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{me.email}</p>
        </div>
      </div>

      {/* Two independent columns on desktop — Basic Info + Preferences on
          the left, Security on the right — so opening Change Password only
          grows its own column instead of pushing Preferences down. On
          mobile it's one stack (the left column is display:contents there)
          with Preferences moved to the end. Admins have no Security card,
          so their Preferences takes the right column instead of leaving it
          empty. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          {/* Basic Info */}
          <form onSubmit={handleSaveInfo} className="flex flex-col gap-4">
            <SectionCard
              title="Basic Info"
              action={
                !isEditingInfo && (
                  <div className="flex items-center gap-2.5 animate-in fade-in duration-300 motion-reduce:animate-none">
                    <button
                      type="button"
                      onClick={() => setIsEditingInfo(true)}
                      className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
                    >
                      <Pencil className="size-3" />
                      Edit
                    </button>
                  </div>
                )
              }
              footer={
                isEditingInfo && (
                  <>
                    <button
                      type="button"
                      onClick={cancelEditInfo}
                      disabled={saveInfo.isPending}
                      className="flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={nameUnchanged || saveInfo.isPending}
                      className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100"
                    >
                      {saveInfo.isPending && <Loader2 className="size-3.5 animate-spin" />}
                      {saveInfo.isPending ? "Saving…" : "Save Changes"}
                    </button>
                  </>
                )
              }
            >
              <div className="divide-y divide-border/70">
                <InfoRow icon={UserRound} label={isEditingInfo ? undefined : "Full Name"} value={savedName}>
                  {isEditingInfo && (
                    <div className="animate-in fade-in duration-300 motion-reduce:animate-none">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-0.5 block text-[11px] text-muted-foreground">First Name</span>
                          <input
                            type="text"
                            required
                            autoFocus
                            autoComplete="given-name"
                            value={draftFirst}
                            onChange={(e) => setDraftFirst(e.target.value)}
                            className={NAME_INPUT}
                          />
                        </label>
                        <label className="block">
                          <span className="mb-0.5 block text-[11px] text-muted-foreground">Last Name</span>
                          <input
                            type="text"
                            required
                            autoComplete="family-name"
                            value={draftLast}
                            onChange={(e) => setDraftLast(e.target.value)}
                            className={NAME_INPUT}
                          />
                        </label>
                      </div>
                      {infoError && <p className="mt-1.5 text-[11px] font-medium text-destructive">{infoError}</p>}
                    </div>
                  )}
                </InfoRow>
                <InfoRow
                  icon={Mail}
                  label="Email"
                  value={me.email}
                  locked
                  lockedHint="Contact an administrator to change your login email"
                />
                <InfoRow
                  icon={Building2}
                  label="Department"
                  value={departmentLabel(me.department)}
                  locked
                  lockedHint="Contact an administrator to change your department"
                />
              </div>
            </SectionCard>

            {/* Preferences — hidden for now, no backend for these settings yet.
            <SectionCard title="Preferences">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="size-4 cursor-pointer accent-primary"
                />
                Email notifications for tasks assigned to me
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={weeklySummary}
                  onChange={(e) => setWeeklySummary(e.target.checked)}
                  className="size-4 cursor-pointer accent-primary"
                />
                Weekly performance summary email
              </label>
            </SectionCard>
            */}
          </form>

          {!isAdmin && (
            <div className="order-last lg:order-none">
              <FunExtrasCard />
            </div>
          )}
        </div>

        {/* Security — hidden for admin accounts, which can't change their
            password from here; their Preferences card sits here instead. */}
        {isAdmin ? (
          <FunExtrasCard />
        ) : (
        <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
          <SectionCard
            title="Security"
            action={
              !isEditingPassword && (
                <div className="flex items-center gap-2.5 animate-in fade-in duration-300 motion-reduce:animate-none">
                  <button
                    type="button"
                    onClick={() => setIsEditingPassword(true)}
                    className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
                  >
                    <Pencil className="size-3" />
                    Change Password
                  </button>
                </div>
              )
            }
            footer={
              isEditingPassword && (
                <>
                  <button
                    type="button"
                    onClick={resetPasswordForm}
                    disabled={changePassword.isPending}
                    className="flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={changePassword.isPending}
                    className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100"
                  >
                    {changePassword.isPending && <Loader2 className="size-3.5 animate-spin" />}
                    {changePassword.isPending ? "Updating…" : "Update Password"}
                  </button>
                </>
              )
            }
          >
            {isEditingPassword ? (
              <div className="space-y-3.5 animate-in fade-in duration-300 motion-reduce:animate-none">
                {/* Same icon tile as the view-mode Password row, so the
                    card doesn't lose its anchor when the fields open — one
                    icon for the group rather than one per field. */}
                <div className="flex items-center gap-3 border-b border-border/70 pb-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <KeyRound className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">Change Password</div>
                    <div className="text-[11px] text-muted-foreground">
                      Enter your current password, then choose a new one
                    </div>
                  </div>
                </div>
                <PasswordField
                  label="Current Password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <PasswordField
                  label="New Password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
                <PasswordField
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Re-Enter New Password"
                  autoComplete="new-password"
                  error={confirmMismatch ? "Passwords don't match." : undefined}
                />

                {passwordError && (
                  <p className="text-[11px] font-medium text-destructive">{passwordError}</p>
                )}
              </div>
            ) : (
              <div className="animate-in fade-in duration-300 motion-reduce:animate-none">
                <InfoRow icon={KeyRound} label="Password" value="••••••••" />
              </div>
            )}
          </SectionCard>
        </form>
        )}
      </div>
    </div>
  )
}

const FUN_LANG_OPTIONS: { value: FunLang; label: string }[] = [
  { value: "th", label: "TH" },
  { value: "en", label: "EN" },
]

/**
 * Turns the playful extras (confetti, mascots, jokes, time-of-day toasts —
 * see shared/lib/playful.ts) on or off for this person, and picks their
 * language (Thai by default). Saved in this browser only; everything else on the page works the same either way.
 */
function FunExtrasCard() {
  const playful = usePlayful()
  const funLang = useFunLang()
  return (
    <SectionCard title="Preferences">
      <label className="flex cursor-pointer items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">Fun Extras</div>
          <div className="text-[11px] text-muted-foreground">
            Confetti, mascots, jokes, time-of-day reminders and a few hidden surprises. Turn off for a quieter dashboard — saved on
            this browser.
          </div>
        </div>
        <Switch checked={playful} onCheckedChange={(on) => setPlayful(on)} aria-label="Fun Extras" />
      </label>
      {/* Greyed out while the extras are off — there's nothing for it to change. */}
      <div
        aria-disabled={!playful}
        className={`mt-4 flex items-center gap-3 border-t border-border/70 pt-4 transition-opacity motion-reduce:transition-none ${
          playful ? "" : "pointer-events-none opacity-50"
        }`}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Languages className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">Language</div>
          <div className="text-[11px] text-muted-foreground">Which language the jokes and greetings use.</div>
        </div>
        <ViewToggle value={funLang} onChange={setFunLang} options={FUN_LANG_OPTIONS} />
      </div>
      {import.meta.env.DEV && <NudgePreview disabled={!playful} />}
    </SectionCard>
  )
}

/**
 * Dev only: pick a time and see the workday toast that would show then
 * (app/ui/workday-nudges.tsx) — no waiting for the clock, and none of the
 * once-a-day / weekday rules.
 */
function NudgePreview({ disabled }: { disabled: boolean }) {
  const [time, setTime] = React.useState("10:00")
  const [nothing, setNothing] = React.useState(false)
  const preview = () => {
    const [h, m] = time.split(":").map(Number)
    const nudge = nudgeAt(h * 60 + m)
    setNothing(!nudge)
    if (!nudge) return
    toast.fun(tf(nudge.text), nudge.emoji)
    if (nudge.party) burstConfetti(document.body, { fireworks: true })
  }
  return (
    <div
      aria-disabled={disabled}
      className={`mt-4 border-t border-border/70 pt-4 transition-opacity motion-reduce:transition-none ${
        disabled ? "pointer-events-none opacity-50" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <AlarmClock className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">Preview time-of-day toast</div>
          <div className="text-[11px] text-muted-foreground">
            {nothing ? "No toast at this time — try 08:30, 10:00, 12:00 or 17:30." : "Dev only — shows the toast for the time you pick."}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 pl-12">
        <TimePicker
          value={time}
          onChange={(v) => {
            setTime(v)
            setNothing(false)
          }}
        />
        <button
          type="button"
          onClick={preview}
          className="h-10 cursor-pointer rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-muted motion-reduce:transition-none"
        >
          Show
        </button>
      </div>
    </div>
  )
}

// Header, identity card and the three SectionCards, shaped like the real
// page — same two-column split, cards in their view state (icon rows, the
// Edit / Change Password button on the title row, no footer). Security is
// shown even though admins don't get it: the role isn't known until /me
// lands, and most accounts aren't admins.
function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-28 sm:h-9" />
        <Skeleton className="h-3 w-64 max-w-full" />
      </div>
      <div className="flex items-center gap-4 rounded-xl border border-border/80 bg-card p-5 shadow-xs">
        <Skeleton className="size-16 shrink-0 rounded-full" />
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-3 w-44" />
        </div>
      </div>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          <SkeletonCard actionWidth="w-14">
            <div className="divide-y divide-border/70">
              {["w-36", "w-48", "w-28"].map((valueWidth) => (
                <div key={valueWidth} className="py-3 first:pt-0 last:pb-0">
                  <SkeletonRow valueWidth={valueWidth} />
                </div>
              ))}
            </div>
          </SkeletonCard>
          <div className="order-last lg:order-none">
            <SkeletonCard>
              <div className="flex items-center gap-3">
                <SkeletonDescribedRow />
                <Skeleton className="h-5 w-9 shrink-0 rounded-full" />
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-border/70 pt-4">
                <SkeletonDescribedRow />
                <Skeleton className="h-9 w-[94px] shrink-0 rounded-full" />
              </div>
            </SkeletonCard>
          </div>
        </div>
        <SkeletonCard actionWidth="w-36">
          <SkeletonRow valueWidth="w-20" />
        </SkeletonCard>
      </div>
    </div>
  )
}

/** SectionCard's frame — title on the left, an optional button-sized block on the right. */
function SkeletonCard({ children, actionWidth }: { children: React.ReactNode; actionWidth?: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
      <div className="space-y-3.5 p-5">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <Skeleton className="h-3 w-24" />
          {actionWidth && <Skeleton className={`h-7 rounded-lg ${actionWidth}`} />}
        </div>
        {children}
      </div>
    </div>
  )
}

/** InfoRow's shape: icon tile, small label, value. */
function SkeletonRow({ valueWidth }: { valueWidth: string }) {
  return (
    <div className="flex items-center gap-3">
      <Skeleton className="size-9 shrink-0 rounded-lg" />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className={`h-3.5 ${valueWidth}`} />
      </div>
    </div>
  )
}

/** A Preferences row's left side: icon tile, name, one line of description. */
function SkeletonDescribedRow() {
  return (
    <>
      <Skeleton className="size-9 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-2.5 w-full max-w-64" />
      </div>
    </>
  )
}
