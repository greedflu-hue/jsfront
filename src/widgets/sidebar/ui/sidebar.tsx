import * as React from "react"
import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import { usePlayful } from "@/shared/lib/playful"
import {
  LayoutDashboard,
  Target,
  BarChart3,
  Users2,
  Receipt,
  Video,
  Radio,
  Palette,
  Send,
  Megaphone,
  Building2,
  UserCog,
  TrendingUp,
  PanelLeftClose,
  PanelLeftOpen,
  Briefcase,
  Check,
  Upload,
  ShieldCheck,
  X,
} from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { DESKTOP_QUERY, useMediaQuery } from "@/shared/lib/use-media-query"
import { useSidebar } from "../model/sidebar-context"
import { DEPARTMENT_LABELS } from "@/shared/model/departments"
import { SlidingIndicator, useSlidingIndicator } from "@/shared/ui/sliding-indicator"

type NavItem = {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  /** Hidden unless the signed-in user's role (GET /me) is admin. */
  adminOnly?: boolean
}

type NavSection = {
  label: string
  items: NavItem[]
}

const MARKETING_NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", to: "/marketing", icon: LayoutDashboard },
      { label: "Today's Focus (Daily)", to: "/marketing/today-focus", icon: Target },
      { label: "Monthly Report", to: "/marketing/monthly-report", icon: BarChart3 },
      { label: "Creator & Content Reports", to: "/marketing/creator-content-reports", icon: Users2 },
    ],
  },
  {
    label: "Data Entry",
    items: [
      { label: "Daily Sales", to: "/marketing/daily-sales", icon: Receipt },
      { label: "Official Live", to: "/marketing/official-live", icon: Video },
      { label: "Affiliate Live", to: "/marketing/affiliate-live", icon: Radio },
      { label: "Content Graphic", to: "/marketing/content-graphic", icon: Palette },
      { label: "KOL Assignments", to: "/marketing/kol-assignments", icon: Send },
      { label: "Promotion Campaigns", to: "/marketing/promotion-campaigns", icon: Megaphone },
      { label: "Data Import", to: "/marketing/data-import", icon: Upload },
    ],
  },
  {
    label: "Manage",
    items: [
      { label: "Brands", to: "/marketing/brands", icon: Building2 },
      { label: "KOL Management", to: "/marketing/kol-management", icon: UserCog },
      { label: "Monthly Targets", to: "/marketing/monthly-targets", icon: TrendingUp },
      { label: "User Management", to: "/marketing/user-management", icon: ShieldCheck, adminOnly: true },
    ],
  },
]

function getGenericNavSections(department: string): NavSection[] {
  return [
    {
      label: "Overview",
      items: [{ label: "Dashboard", to: `/${department}`, icon: LayoutDashboard }],
    },
    {
      // Same User Management as Marketing's, under this department's URL
      // so the sidebar stays on it. Hidden for non-admins (and the section
      // with it, since it's the only item).
      label: "Manage",
      items: [
        { label: "User Management", to: `/${department}/user-management`, icon: ShieldCheck, adminOnly: true },
      ],
    },
  ]
}

function getNavSections(department: string): NavSection[] {
  return department === "marketing" ? MARKETING_NAV_SECTIONS : getGenericNavSections(department)
}

export function Sidebar() {
  const { isCollapsed: isCollapsedPref, toggleSidebar, isMobileOpen, setIsMobileOpen } = useSidebar()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  // Below md the sidebar is a slide-in drawer, always shown expanded; the
  // collapsed (icon-only) rail is a desktop-only preference.
  const isCollapsed = isDesktop && isCollapsedPref
  const isDrawerOpen = !isDesktop && isMobileOpen
  const location = useLocation()
  const navRef = React.useRef<HTMLElement>(null)
  const indicator = useSlidingIndicator(navRef, 'a[data-status="active"]', [location.pathname, isCollapsed])
  const navigate = useNavigate()
  const [isDeptPopoverOpen, setIsDeptPopoverOpen] = React.useState(false)

  const pathSegment = location.pathname.split("/")[1] || "marketing"
  const currentDept = pathSegment in DEPARTMENT_LABELS ? pathSegment : "marketing"
  const { role } = useAuth()
  const navSections = getNavSections(currentDept)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.adminOnly || role === "admin"),
    }))
    .filter((section) => section.items.length > 0)

  // Navigating from the drawer closes it, so the new page isn't hidden behind it.
  React.useEffect(() => {
    setIsMobileOpen(false)
  }, [location.pathname, setIsMobileOpen])

  // Leaving mobile width with the drawer open shouldn't leave it open for
  // the next time the window shrinks.
  React.useEffect(() => {
    if (isDesktop) setIsMobileOpen(false)
  }, [isDesktop, setIsMobileOpen])

  useEscapeKey(isDrawerOpen, () => setIsMobileOpen(false))

  const handleSelectDept = (dept: string) => {
    navigate({ to: "/$department", params: { department: dept } })
    setIsDeptPopoverOpen(false)
  }

  return (
    <>
      {/* Mobile backdrop — tapping outside the drawer closes it. Always
          mounted so it can fade out alongside the drawer sliding away
          (visibility flips only after the fade, so it never blocks taps). */}
      <div
        aria-hidden
        onClick={() => setIsMobileOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-[opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none md:hidden ${
          isDrawerOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-300 ease-in-out [scrollbar-width:none] md:relative md:z-auto md:translate-x-0 ${
          isDrawerOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        } ${
          isCollapsed ? "w-[68px] items-center px-2 py-5 gap-2" : "w-[251px] px-5 py-6 gap-6"
        }`}
      >
        {/* 1. Header & Brand Emblem */}
        {!isCollapsed ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <PlayfulLogo className="size-8 rounded-lg text-sm" />
              <span className="text-base font-bold tracking-tight text-foreground">
                JSW ASSET
              </span>
            </div>

            <button
              type="button"
              onClick={isDesktop ? toggleSidebar : () => setIsMobileOpen(false)}
              title={isDesktop ? "Collapse Sidebar" : "Close Menu"}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent/60 text-sidebar-foreground/70 transition-all hover:bg-sidebar-accent hover:text-foreground active:scale-95"
            >
              {isDesktop ? <PanelLeftClose className="size-4" /> : <X className="size-4" />}
            </button>
          </div>
        ) : (
          <>
            <PlayfulLogo className="size-9.5 rounded-xl text-base" />
            <button
              type="button"
              onClick={toggleSidebar}
              title="Expand Sidebar"
              className="flex size-9.5 cursor-pointer items-center justify-center rounded-xl border border-sidebar-border bg-sidebar-accent/70 text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:scale-105 active:scale-95 shadow-2xs"
            >
              <PanelLeftOpen className="size-4.5 text-foreground" />
            </button>
          </>
        )}

        {/* 2. Department Selector */}
        {!isCollapsed ? (
          <Select value={currentDept} onValueChange={(val) => val && handleSelectDept(val)}>
            <SelectTrigger className="h-[38px] w-full justify-between rounded-lg border-sidebar-border bg-sidebar-accent text-xs font-semibold text-sidebar-foreground shadow-2xs">
              <SelectValue>
                {(value: string) => DEPARTMENT_LABELS[value] ?? value}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DEPARTMENT_LABELS).map(([val, label]) => (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Popover open={isDeptPopoverOpen} onOpenChange={setIsDeptPopoverOpen}>
            <PopoverTrigger
              title={`Department: ${DEPARTMENT_LABELS[currentDept] ?? currentDept}`}
              className="flex size-9.5 cursor-pointer items-center justify-center rounded-xl border border-sidebar-border bg-sidebar-accent text-sidebar-foreground transition-all hover:bg-sidebar-accent/80 hover:scale-105 shadow-2xs outline-none"
            >
              <Briefcase className="size-4 text-primary shrink-0" />
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={12} className="w-[210px] p-2 rounded-2xl shadow-xl">
              <div className="flex flex-col gap-1">
                <span className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                  Select Department
                </span>
                {Object.entries(DEPARTMENT_LABELS).map(([val, label]) => {
                  const isSelected = currentDept === val
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectDept(val)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-bold shadow-xs"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span>{label}</span>
                      {isSelected && <Check className="size-3.5" />}
                    </button>
                  )
                })}
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* Divider between Department and Nav in collapsed mode */}
        {isCollapsed && <div className="h-px w-7 bg-sidebar-border/70 my-0.5" />}

        {/* 3. Navigation Sections */}
        <nav ref={navRef} className={`relative flex flex-col ${isCollapsed ? "gap-2 w-full items-center" : "gap-6"}`}>
          {/* One highlight that slides to whichever item is active. */}
          <SlidingIndicator box={indicator} className={`bg-sidebar-primary shadow-xs ${isCollapsed ? "rounded-xl" : "rounded-lg"}`} />
          {navSections.map((section, idx) => (
            <div key={section.label} className={`flex flex-col ${isCollapsed ? "gap-2 items-center w-full" : "gap-1"}`}>
              {/* Section Header or Divider */}
              {!isCollapsed ? (
                <p className="px-2 text-[11.5px] font-bold uppercase tracking-wider text-sidebar-foreground/50">
                  {section.label}
                </p>
              ) : (
                idx > 0 && <div className="h-px w-7 bg-sidebar-border/70 my-0.5" />
              )}

              {/* Nav Items */}
              {section.items.map((item) => (
                <NavLink key={item.label} item={item} isCollapsed={isCollapsed} />
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}

function NavLink({ item, isCollapsed }: { item: NavItem; isCollapsed: boolean }) {
  const Icon = item.icon

  if (isCollapsed) {
    return (
      <div className="relative flex justify-center group">
        <Link
          to={item.to}
          activeOptions={{ exact: true }}
          className="relative z-10 flex size-9.5 items-center justify-center rounded-xl text-sidebar-foreground/75 transition-all duration-200 hover:bg-sidebar-accent hover:text-foreground data-[status=active]:bg-transparent data-[status=active]:text-sidebar-primary-foreground active:scale-95"
        >
          <Icon className="size-4.5 shrink-0" />
        </Link>

        {/* Floating Tooltip on Hover */}
        <div className="pointer-events-none absolute left-full top-1/2 ml-3 -translate-y-1/2 z-50 hidden items-center whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1 text-xs font-bold text-popover-foreground shadow-lg group-hover:flex animate-in fade-in zoom-in-95 duration-150">
          {item.label}
        </div>
      </div>
    )
  }

  return (
    <Link
      to={item.to}
      activeOptions={{ exact: true }}
      className="group/nav relative z-10 flex items-center gap-3 rounded-lg py-2 px-3 text-xs font-semibold text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-foreground data-[status=active]:bg-transparent data-[status=active]:font-bold data-[status=active]:text-sidebar-primary-foreground"
    >
      {/* Icon nudges right on hover — not on the active item, which already stands out. */}
      <Icon className="size-4 shrink-0 transition-transform duration-200 group-hover/nav:translate-x-0.5 group-data-[status=active]/nav:translate-x-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

const LOGO_PETS = ["🐶", "🐱", "🐹", "🦊", "🐼"]

// Seven quick clicks on the "J" spin it into the team pet for a few seconds.
function PlayfulLogo({ className }: { className: string }) {
  const clicks = React.useRef<number[]>([])
  const [pet, setPet] = React.useState<string | null>(null)

  const playful = usePlayful()

  const handleClick = () => {
    if (pet || !playful) return
    const now = Date.now()
    clicks.current = [...clicks.current.filter((t) => now - t < 2500), now]
    if (clicks.current.length < 7) return
    clicks.current = []
    setPet(LOGO_PETS[Math.floor(Math.random() * LOGO_PETS.length)])
    window.setTimeout(() => setPet(null), 4000)
  }

  return (
    <div
      onClick={handleClick}
      className={`flex shrink-0 items-center justify-center bg-primary text-primary-foreground font-black shadow-xs select-none ${className}`}
    >
      <span key={pet ?? "J"} className={pet ? "animate-spin-pop motion-reduce:animate-none" : ""}>
        {pet ?? "J"}
      </span>
    </div>
  )
}
