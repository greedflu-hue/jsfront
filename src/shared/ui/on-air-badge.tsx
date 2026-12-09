import { usePlayful } from "@/shared/lib/playful"

// Pulsing red "LIVE" marker for a session that's on air right now — glows
// and flickers now and then like a neon sign outside a bar.
export function OnAirBadge({ className = "" }: { className?: string }) {
  const playful = usePlayful()
  return (
    <span
      title="On Air Now"
      className={`inline-flex ${playful ? "animate-neon" : ""} items-center gap-1 rounded-full bg-red-500/10 motion-reduce:animate-none px-2 py-0.5 text-[10px] leading-none font-bold tracking-wide text-red-600 dark:text-red-400 ${className}`}
    >
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75 motion-reduce:hidden" />
        <span className="relative inline-flex size-1.5 rounded-full bg-red-500" />
      </span>
      LIVE
    </span>
  )
}
