import { Lock } from "lucide-react"
import { usePlayful } from "@/shared/lib/playful"

/**
 * The left icon of a password field. A plain lock until you're in the
 * field, then a monkey covering its eyes (🙈) while you type, and the same
 * monkey looking straight at it (🐵) when the password is shown. (🫣 reads
 * as "eyes covered" at this size on macOS, so it isn't used.)
 */
export function PeekingMonkey({ focused, revealed }: { focused: boolean; revealed: boolean }) {
  const playful = usePlayful()
  const face = !playful ? null : revealed ? "🐵" : focused ? "🙈" : null
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-3 flex size-4 -translate-y-1/2 items-center justify-center"
    >
      {face ? (
        <span
          key={face}
          className="text-[15px] leading-none animate-in zoom-in-50 duration-200 motion-reduce:animate-none"
        >
          {face}
        </span>
      ) : (
        <Lock className="size-4 text-muted-foreground/70 animate-in fade-in duration-200 motion-reduce:animate-none" />
      )}
    </span>
  )
}
