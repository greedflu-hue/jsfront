import * as React from "react"
import { cn } from "@/shared/lib/utils"
import { dicebearAvatarUrl } from "@/shared/lib/dicebear"
import { AdminAvatar } from "./admin-avatar"
import { Skeleton } from "./skeleton"

interface UserAvatarProps {
  /** Stable per-user value (email) — each account gets its own DiceBear character. */
  identity: string | null | undefined
  className?: string
}

/**
 * The signed-in user's avatar: a DiceBear character seeded from their
 * identity, a bit of fun for the dashboard. A skeleton circle while /me
 * is loading; the drawn AdminAvatar if there's no identity or the image
 * can't be fetched.
 */
export function UserAvatar({ identity, className }: UserAvatarProps) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [identity])

  // undefined = /me still loading: a placeholder circle rather than the
  // drawn fallback, which would otherwise flash before the real avatar.
  if (identity === undefined) return <Skeleton className={cn("size-11 shrink-0 rounded-full", className)} />
  if (!identity || failed) return <AdminAvatar className={className} />

  return (
    <div
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 shadow-xs select-none dark:bg-blue-950/60",
        className
      )}
    >
      <img
        src={dicebearAvatarUrl(identity)}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        className="size-full scale-110 object-cover"
      />
    </div>
  )
}
