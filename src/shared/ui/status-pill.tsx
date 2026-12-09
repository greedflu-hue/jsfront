const STATUS_PILL: Record<string, string> = {
  Scheduled: "bg-blue-600",
  Completed: "bg-emerald-600",
  Cancelled: "bg-muted text-muted-foreground",
}

/** Solid colored status pill shared by Official Live and Affiliate Live. */
export function StatusPill({ status }: { status: string }) {
  const isMuted = status === "Cancelled"
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] leading-none shadow-xs ${
        isMuted ? "font-semibold" : "font-bold text-white"
      } ${STATUS_PILL[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  )
}
