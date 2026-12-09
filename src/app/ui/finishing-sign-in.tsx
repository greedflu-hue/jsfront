// Waiting on the token exchange (or on this route's own code, see the
// /auth/callback route's pendingComponent).
export function FinishingSignIn() {
  return (
    <div className="mt-6 flex flex-col items-center text-center" aria-busy="true">
      <div className="flex h-14 items-center gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
      <p className="mt-4 text-sm font-semibold text-foreground">Finishing Sign-In</p>
      <p className="mt-1 text-xs text-muted-foreground">Checking your account with JSW…</p>
    </div>
  )
}
