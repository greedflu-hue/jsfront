import type * as React from "react"
import type { LucideIcon } from "lucide-react"
import { Link } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { Skeleton } from "@/shared/ui/skeleton"

const TONE = {
  primary: "bg-primary/10 text-primary ring-primary/5",
  amber: "bg-amber-50 text-amber-500 ring-amber-50/50 dark:bg-amber-950/40 dark:ring-amber-950/20",
  muted: "bg-muted text-muted-foreground ring-muted/40",
} as const

/**
 * A whole-page message in a centred card — no access, under construction,
 * not found. Icon tile, heading, one or two lines of explanation, then
 * `children` for the way out (usually PageStateLink).
 */
export function PageState({
  icon: Icon,
  visual,
  tone = "primary",
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon
  /** Replaces the icon tile with a custom illustration. */
  visual?: React.ReactNode
  tone?: keyof typeof TONE
  title: string
  description: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-border/80 bg-card px-6 py-14 text-center shadow-xs sm:py-20",
        className
      )}
    >
      {visual ?? (
        <div className={cn("flex size-16 items-center justify-center rounded-2xl ring-8", TONE[tone])}>
          <Icon className="size-7" />
        </div>
      )}
      <h2 className="mt-5 text-lg font-bold text-foreground">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-6 flex flex-col items-center gap-4">{children}</div>}
    </div>
  )
}

/** PageState's shape as a skeleton, for while we don't know which state to show yet. */
export function PageStateSkeleton() {
  return (
    <div className="flex flex-col items-center rounded-xl border border-border/80 bg-card px-6 py-14 shadow-xs sm:py-20">
      <Skeleton className="size-16 rounded-2xl" />
      <Skeleton className="mt-5 h-5 w-40" />
      <Skeleton className="mt-2.5 h-3 w-72 max-w-full" />
      <Skeleton className="mt-1.5 h-3 w-56 max-w-full" />
      <Skeleton className="mt-6 h-9 w-40 rounded-lg" />
    </div>
  )
}

/** The primary "go somewhere else" button under a PageState. */
export function PageStateLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
    >
      <ArrowLeft className="size-3.5" />
      {children}
    </Link>
  )
}

/** Page title above a PageState, matching every other page's header. */
export function PageStateLayout({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {title && (
        <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
          {title}
        </h1>
      )}
      {children}
    </div>
  )
}
