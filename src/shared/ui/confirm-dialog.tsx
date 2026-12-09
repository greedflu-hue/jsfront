import * as React from "react"
import { Loader2, X, type LucideIcon } from "lucide-react"
import { useEscapeKey } from "@/shared/lib/use-escape-key"

/**
 * danger  — removes something or locks someone out (Delete, Disable, Reject)
 * warning — has side effects but can be undone (Archive, Reset Password)
 * success — lets someone in (Approve) — same green as the row's Approve button
 * default — nothing to worry about (Unarchive, Change Role)
 */
export type ConfirmTone = "danger" | "warning" | "success" | "default"

const TONE: Record<ConfirmTone, { icon: string; button: string }> = {
  danger: {
    icon: "bg-destructive/10 text-destructive ring-destructive/5",
    button: "bg-[#b91c1c] text-white hover:bg-[#991b1b]",
  },
  warning: {
    icon: "bg-amber-500/10 text-amber-600 ring-amber-500/5 dark:text-amber-400",
    button: "bg-amber-600 text-white hover:bg-amber-700",
  },
  success: {
    icon: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/5 dark:text-emerald-400",
    button: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  default: {
    icon: "bg-primary/10 text-primary ring-primary/5",
    button: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
}

interface ConfirmDialogProps {
  isOpen: boolean
  tone: ConfirmTone
  icon: LucideIcon
  title: string
  /** The question itself — one or two sentences. */
  children: React.ReactNode
  /** Smaller print under the body, e.g. when to use something else instead. */
  note?: React.ReactNode
  confirmLabel: string
  isSubmitting?: boolean
  error?: string
  onClose: () => void
  onConfirm: () => void
}

/**
 * Every "are you sure?" in the app — Delete, Archive, Disable Account… —
 * so they all look and behave the same. Centered alert layout: icon,
 * title and body stacked, two equal-width buttons underneath.
 */
export function ConfirmDialog({
  isOpen,
  tone,
  icon: Icon,
  title,
  children,
  note,
  confirmLabel,
  isSubmitting = false,
  error,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = React.useId()
  const close = () => {
    if (!isSubmitting) onClose()
  }
  useEscapeKey(isOpen, close)
  if (!isOpen) return null

  const t = TONE[tone]

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0 motion-reduce:animate-none"
      onClick={close}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-[400px] rounded-2xl border border-border bg-card p-6 text-center shadow-2xl animate-in zoom-in-95 motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          disabled={isSubmitting}
          className="group/icon absolute top-3.5 right-3.5 flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 motion-reduce:transition-none"
        >
          <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90 motion-reduce:transition-none" />
        </button>

        <div className={`mx-auto mt-1 flex size-12 items-center justify-center rounded-full ring-8 ${t.icon}`}>
          <Icon className="size-5.5" />
        </div>

        <h3 id={titleId} className="mt-5 text-base font-bold text-foreground">
          {title}
        </h3>
        <div className="mt-1.5 text-sm leading-relaxed text-muted-foreground [&_b]:font-semibold [&_b]:text-foreground">
          {children}
        </div>

        {note && (
          <p className="mt-4 rounded-xl bg-muted/50 px-3.5 py-2.5 text-left text-xs leading-relaxed text-muted-foreground">
            {note}
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-left text-xs font-semibold text-destructive">
            {error}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={close}
            disabled={isSubmitting}
            className="flex h-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 disabled:opacity-50 motion-reduce:transition-none"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-xs transition-colors active:scale-[0.98] disabled:opacity-70 motion-reduce:transition-none ${t.button}`}
          >
            {isSubmitting && <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
