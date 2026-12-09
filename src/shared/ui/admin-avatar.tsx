import { cn } from "@/shared/lib/utils"

export function AdminAvatar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 shadow-xs select-none dark:bg-blue-950/60",
        className
      )}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-full scale-105"
      >
        {/* Shirt / Shoulders */}
        <path
          d="M18 96 C18 75 32 70 50 70 C68 70 82 75 82 96"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M36 74 L42 96 M64 74 L58 96"
          stroke="#1E293B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M44 70 L44 78 L56 78 L56 70"
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Neck */}
        <rect
          x="44"
          y="56"
          width="12"
          height="16"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="3"
        />

        {/* Face */}
        <path
          d="M34 40 C34 26 66 26 66 40 C66 54 58 60 50 60 C42 60 34 54 34 40 Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="3.5"
        />

        {/* Ears */}
        <circle cx="33" cy="42" r="3.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
        <circle cx="67" cy="42" r="3.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />

        {/* Hair */}
        <path
          d="M33 36 C32 24 42 16 52 16 C60 16 68 20 67 34 C64 28 58 26 50 28 C42 30 38 32 33 36 Z"
          fill="#1E293B"
        />
        <path
          d="M45 18 C46 12 50 10 52 14 C54 11 58 13 56 18"
          fill="#1E293B"
        />

        {/* Sunglasses */}
        <rect
          x="35"
          y="36"
          width="12.5"
          height="9.5"
          rx="2"
          fill="#1E293B"
        />
        <rect
          x="52.5"
          y="36"
          width="12.5"
          height="9.5"
          rx="2"
          fill="#1E293B"
        />
        <line
          x1="47.5"
          y1="40"
          x2="52.5"
          y2="40"
          stroke="#1E293B"
          strokeWidth="3"
        />
        {/* Sunglasses Highlights */}
        <line x1="37" y1="38" x2="41" y2="42" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="55" y1="38" x2="59" y2="42" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />

        {/* Nose & Mouth */}
        <path d="M50 47 L48.5 50 L51.5 50" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        <path d="M46 54 Q50 56.5 54 54" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  )
}
