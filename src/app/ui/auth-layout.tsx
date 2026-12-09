import { Outlet } from "@tanstack/react-router"
import { AutoHeight } from "@/shared/ui/auto-height"
import { FadeIn } from "@/shared/ui/fade-in"
import { Skeleton } from "@/shared/ui/skeleton"

// Background, logo and title stay put across /login ⇄ /register; only the
// card's height animates and the page's own content (subtitle + form) fades.
export function AuthLayout({ pathname }: { pathname: string }) {
  return (
    // overflow-clip, not hidden: hidden lets focusing an input scroll this box
    // sideways (the blurred circles overflow it), knocking the card off centre.
    <div className="relative flex min-h-screen items-center justify-center overflow-clip bg-background px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 size-72 rounded-full bg-primary/10 blur-3xl" />

      {/* data-auth-card: the pages shake it on a failed submit (shakeElement). */}
      <div data-auth-card className="relative w-full max-w-[400px] rounded-xl border border-border/80 bg-card shadow-xl">
        <AutoHeight className="rounded-xl">
          <div className="p-7">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-lg shadow-xs select-none">
                J
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">JSW Monitoring Platform</h1>
            </div>
            <FadeIn key={pathname}>
              <Outlet />
            </FadeIn>
          </div>
        </AutoHeight>
      </div>
    </div>
  )
}

// The router's pending view for /login and /register — the app-wide
// RoutePending is a whole page and wouldn't fit inside the card.
export function AuthPending() {
  return (
    <div className="mt-1 flex flex-col gap-4" aria-busy="true">
      <Skeleton className="mx-auto mb-3 h-3 w-36" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      ))}
      <Skeleton className="mt-1 h-10 w-full rounded-xl" />
    </div>
  )
}
