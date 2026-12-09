// Green ring that pops in, then a check mark that draws itself — for the
// moment a long task finishes (Data Import's commit).
export function SuccessCheck({ className = "size-10" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 animate-in zoom-in-50 fade-in duration-300 motion-reduce:animate-none dark:text-emerald-400 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[55%]" fill="none" aria-hidden="true">
        {/* pathLength=1 so the draw keyframe works in 0→1 regardless of the path's real length */}
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          pathLength={1}
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          className="animate-draw motion-reduce:animate-none"
        />
      </svg>
    </span>
  )
}
