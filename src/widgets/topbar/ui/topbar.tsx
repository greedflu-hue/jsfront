import { useState, type ReactNode } from "react"
import { useNavigate } from "@tanstack/react-router"
import { ShieldCheck, LogOut, UserRound, Menu } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { UserAvatar } from "@/shared/ui/user-avatar"
import { Skeleton } from "@/shared/ui/skeleton"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { roleLabelOf } from "@/shared/api/users"
import { useNow } from "@/shared/lib/on-air"
import { isWeekend, workPeriodOf } from "@/shared/lib/work-hours"
import { tf, usePlayful } from "@/shared/lib/playful"

type Greeting = { before: string; after: string; emoji: string }
const g = (before: string, emoji: string, after = ""): Greeting => ({ before, after, emoji })

// `before` + bold first name + `after`, then the emoji. Weekends, late
// nights and the edges of the office day (shared/lib/work-hours.ts) get a
// one-liner — Thai for Thai browsers, a gentler English one otherwise (see
// shared/lib/playful.ts). With the extras off it's always the plain greeting.
function greetingFor(now: Date, playful: boolean): Greeting {
  const hour = now.getHours()
  const day = now.getDay() // 0 = Sunday
  const plain = hour < 12 ? g("Good morning, ", "👋") : hour < 17 ? g("Good afternoon, ", "👋") : g("Good evening, ", "👋")
  if (!playful) return plain
  if (hour < 5) return tf({ th: g("ยังไม่นอนอีกเหรอ ", "👀"), en: g("Up late, ", "🌙", "?") })
  if (isWeekend(now)) return tf({ th: g("วันหยุดยังมาทำงาน ", "🫡", " ขยันเกิน"), en: g("Happy weekend, ", "🌤️") })
  const period = workPeriodOf(now)
  if (period === "early") return tf({ th: g("มาเช้าจัง ", "☀️"), en: g("Early start, ", "☀️") })
  if (period === "lunch") return tf({ th: g("พักเที่ยงอยู่นะ ", "🍚", " ไปกินข้าวเถอะ"), en: g("Enjoy your lunch, ", "🍚") })
  if (period === "after-hours")
    return day === 5
      ? tf({ th: g("จะดูยอดทำไม ไปเที่ยวเถอะ ", "🍻"), en: g("Happy Friday, ", "🎉") })
      : tf({ th: g("เลิกงานแล้วนะ ", "🏠", " กลับบ้านได้แล้ว"), en: g("Good evening, ", "🏠", " — don't stay too late") })
  if (day === 1 && hour < 10) return tf({ th: g("สู้ ๆ นะวันจันทร์ ", "☕"), en: g("Happy Monday, ", "☕") })
  return plain
}

// onOpenMenu opens the mobile sidebar drawer; the app layout wires it up so
// this widget doesn't depend on the sidebar widget directly. `extra` sits
// left of the greeting — a page-specific slot (the Dashboard's today pill).
export function Topbar({ onOpenMenu, extra }: { onOpenMenu: () => void; extra?: ReactNode }) {
  const { logout, me } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  // Awaits the server round-trip before navigating — mirrors App 1's
  // Topbar/Sidebar logout (src/widgets/dashboard-shell/ui/Topbar.tsx).
  const handleLogout = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    await logout()
    navigate({ to: "/login" })
  }

  const firstName = me?.firstName || me?.fullName?.split(" ")[0]
  // Ticks every minute so an open page moves from morning to afternoon on its own.
  const now = useNow()
  const playful = usePlayful()
  const greeting = greetingFor(now, playful)

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border bg-sidebar px-4 md:justify-end md:px-8">
      {/* Mobile only — the sidebar is a hidden drawer below md */}
      <button
        type="button"
        onClick={onOpenMenu}
        title="Open Menu"
        aria-label="Open Menu"
        className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent/60 text-foreground transition-all hover:bg-sidebar-accent active:scale-95 md:hidden"
      >
        <Menu className="size-5" />
      </button>

      <div className="flex items-center gap-4">
        {extra}
        <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          {/* Greeting + avatar are one trigger — clicking either opens the account menu. */}
          <PopoverTrigger
            aria-label="Account Menu"
            className={`group flex cursor-pointer items-center gap-3 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring md:py-1 md:pr-1 md:pl-4 md:hover:bg-sidebar-accent ${
              isMenuOpen ? "md:bg-sidebar-accent" : ""
            }`}
          >
            {firstName && (
              <span className="hidden text-sm text-muted-foreground animate-in fade-in duration-500 md:inline">
                {greeting.before}
                <span className="font-semibold text-foreground">{firstName}</span>
                {greeting.after} <span aria-hidden="true">{greeting.emoji}</span>
              </span>
            )}
            <UserAvatar
              identity={me?.email}
              className="size-10 rounded-full transition-shadow group-hover:ring-2 group-hover:ring-ring/50 md:group-hover:ring-0"
            />
          </PopoverTrigger>

          <PopoverContent align="end" sideOffset={10} className="w-[240px] rounded-2xl p-4 shadow-xl">
            {/* User Info Header */}
            <div className="flex items-center gap-3">
              <UserAvatar identity={me?.email} className="size-10" />
              {me ? (
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold text-foreground">{me.fullName || me.email}</span>
                  <span className="truncate text-xs text-muted-foreground">{me.email}</span>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-36" />
                </div>
              )}
            </div>

            {/* Divider */}
            <hr className="my-3.5 border-t border-border/70" />

            {/* Menu Items */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-muted-foreground transition-colors">
                <ShieldCheck className="size-4.5 shrink-0 stroke-[1.75]" />
                {me ? (
                  <span className="text-xs font-normal text-muted-foreground/90">{roleLabelOf(me)}</span>
                ) : (
                  <Skeleton className="h-3 w-16" />
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false)
                  navigate({ to: "/profile" })
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-foreground transition-colors hover:bg-muted"
              >
                <UserRound className="size-4.5 shrink-0 stroke-[1.75]" />
                <span className="text-xs font-semibold">View Profile</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                title={playful ? tf({ th: "ไปจริงเหรอ…", en: "Leaving already?" }) : undefined}
                className="group/logout flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut className="size-4.5 shrink-0 stroke-[1.75]" />
                <span className="text-xs font-bold">
                  {isLoggingOut ? "Signing Out..." : "Sign Out"}
                </span>
                {/* Doesn't want you to go — but still lets you. */}
                {playful && (
                  <span
                    aria-hidden="true"
                    className="ml-auto translate-x-1 scale-50 text-base leading-none opacity-0 transition-all duration-300 group-hover/logout:translate-x-0 group-hover/logout:scale-100 group-hover/logout:opacity-100 motion-reduce:transition-none"
                  >
                    🥺
                  </span>
                )}
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  )
}
