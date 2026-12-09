import type { LucideIcon } from "lucide-react"
import { AlertCircle, Clock, RotateCcw, SearchX, ServerCrash, WifiOff } from "lucide-react"

interface Described {
  icon: LucideIcon
  /** Plain-language explanation shown under the title. */
  detail: string
}

/**
 * Turns whatever the query threw into something a person can act on.
 * Axios errors are matched by shape (`code` / `response.status`) so this
 * file doesn't need axios itself.
 */
function describe(error: unknown): Described {
  const e = error as {
    code?: string
    message?: string
    response?: { status?: number; data?: { message?: unknown } }
  } | null
  if (e?.code === "ERR_NETWORK" || e?.message === "Network Error") {
    return { icon: WifiOff, detail: "Can't reach the server. Check your connection, then try again." }
  }
  if (e?.code === "ECONNABORTED" || e?.code === "ETIMEDOUT") {
    return { icon: Clock, detail: "The server took too long to respond. Try again in a moment." }
  }
  const status = e?.response?.status
  if (status && status >= 500) {
    return { icon: ServerCrash, detail: `The server ran into a problem (${status}). Try again in a moment.` }
  }
  if (status === 403) {
    return { icon: AlertCircle, detail: "Your account doesn't have access to this data." }
  }
  if (status === 404) {
    return { icon: SearchX, detail: "This data couldn't be found. It may have been removed." }
  }
  if (status && status >= 400) {
    // NestJS sends { message: string | string[] } — prefer that over axios's
    // "Request failed with status code 4xx".
    const raw = e?.response?.data?.message
    const fromServer = Array.isArray(raw) ? raw.filter((m) => typeof m === "string").join(" ") : raw
    return {
      icon: AlertCircle,
      detail: typeof fromServer === "string" && fromServer ? fromServer : "The request couldn't be completed.",
    }
  }
  return {
    icon: AlertCircle,
    detail: error instanceof Error && error.message ? error.message : "Something went wrong. Try again.",
  }
}

function RetryButton({ onRetry }: { onRetry: () => void }) {
  return (
    <button
      type="button"
      onClick={onRetry}
      className="group/icon inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg whitespace-nowrap border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/60 active:scale-[0.98] motion-reduce:transition-none"
    >
      <RotateCcw className="size-3 transition-transform duration-300 group-hover/icon:-rotate-180 motion-reduce:transition-none" />
      Try Again
    </button>
  )
}

/**
 * Load-error block with a Try Again button that re-runs the failed query.
 * Same shape as TableEmptyRow (icon tile, title, hint, action) in red, so
 * empty and failed tables read as one family. `compact` is a single left-
 * aligned line for small cards where the full block wouldn't fit.
 */
export function ErrorState({
  error,
  fallback,
  onRetry,
  compact = false,
  className = "",
}: {
  error: unknown
  /** What failed, e.g. "Failed to load KOL assignments" — used as the title. */
  fallback: string
  onRetry?: () => void
  compact?: boolean
  className?: string
}) {
  const { icon: Icon, detail } = describe(error)

  if (compact) {
    return (
      <div role="alert" className={`flex flex-wrap items-center gap-2.5 text-xs ${className}`}>
        <span className="inline-flex items-center gap-1.5 text-destructive">
          <Icon className="size-3.5 shrink-0" />
          {detail}
        </span>
        {onRetry && <RetryButton onRetry={onRetry} />}
      </div>
    )
  }

  return (
    <div role="alert" className={`flex flex-col items-center justify-center px-6 py-10 text-center ${className}`}>
      <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <Icon className="size-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-foreground">{fallback}</p>
      <p className="mt-1 max-w-sm text-xs text-balance text-muted-foreground">{detail}</p>
      {onRetry && (
        <div className="mt-4">
          <RetryButton onRetry={onRetry} />
        </div>
      )}
    </div>
  )
}

/** ErrorState as a full-width table row, for a <tbody>'s error branch. */
export function TableErrorRow({
  columns,
  ...props
}: {
  columns: number
  error: unknown
  fallback: string
  onRetry?: () => void
}) {
  return (
    <tr>
      <td colSpan={columns} className="p-0 font-normal">
        {/* .table-empty pins it to the visible width on wide, scrolling tables. */}
        <ErrorState {...props} className="table-empty" />
      </td>
    </tr>
  )
}
