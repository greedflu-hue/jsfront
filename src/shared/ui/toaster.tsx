import * as React from "react"
import { CheckCircle2, XCircle, X } from "lucide-react"
import { isPlayful } from "@/shared/lib/playful"

type ToastKind = "success" | "error" | "fun"
interface ToastItem {
  id: number
  kind: ToastKind
  message: string
  /** Shown instead of the icon for "fun" toasts. */
  emoji?: string
}

// A tiny module-level store, so any component (or a mutation's onSuccess)
// can fire a toast without a provider: toast.success("Brand archived").
let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id)
  emit()
}

function push(kind: ToastKind, message: string, emoji?: string) {
  const id = nextId++
  // Newest on top, at most 3 on screen.
  items = [{ id, kind, message, emoji }, ...items].slice(0, 3)
  emit()
  // Fun toasts stay a bit longer — nobody is waiting on them, so they're easy to miss.
  window.setTimeout(() => dismiss(id), kind === "success" ? 3500 : kind === "error" ? 6000 : 7000)
}

export const toast = {
  success: (message: string) => push("success", message),
  error: (message: string) => push("error", message),
  /** For the easter eggs — an emoji in place of the status icon. */
  // Dropped when the viewer has turned the extras off (Profile → Fun extras).
  fun: (message: string, emoji = "😄") => {
    if (isPlayful()) push("fun", message, emoji)
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Mounted once in the app shell; renders toasts bottom-right. */
export function Toaster() {
  const current = React.useSyncExternalStore(subscribe, () => items)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-6 bottom-6 z-[60] flex w-[340px] max-w-[calc(100vw-3rem)] flex-col gap-2"
    >
      {current.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex gap-2.5 rounded-xl border shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200 motion-reduce:animate-none ${
            t.kind === "fun"
              ? "items-center border-primary/30 bg-card bg-gradient-to-r from-primary/10 to-card px-3.5 py-3 text-sm ring-1 ring-primary/10 slide-in-from-bottom-4"
              : "items-start border-border/80 bg-card px-4 py-3 text-xs"
          }`}
        >
          {t.kind === "fun" ? (
            // Bigger and on its own tinted badge, so a time-of-day nudge reads
            // as something to look at rather than another "Saved" toast.
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xl leading-none animate-boing [animation-delay:150ms] motion-reduce:animate-none"
            >
              {t.emoji}
            </span>
          ) : t.kind === "success" ? (
            <CheckCircle2 className="mt-px size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <XCircle className="mt-px size-4 shrink-0 text-destructive" />
          )}
          <span className={`flex-1 text-foreground ${t.kind === "fun" ? "font-semibold" : "font-medium"}`}>{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="-m-1 flex size-5 shrink-0 self-start cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  )
}
