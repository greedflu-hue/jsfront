import { Outlet, useLocation, useRouterState } from "@tanstack/react-router"
import { Sidebar, SidebarProvider, useSidebar } from "@/widgets/sidebar"
import { Topbar } from "@/widgets/topbar"
import { Toaster } from "@/shared/ui/toaster"
import { ModalExitAnimator } from "@/shared/ui/modal-exit-animator"
import { PreloadRouteChunks } from "@/app/ui/preload-route-chunks"
import { KonamiEasterEgg } from "@/app/ui/konami-easter-egg"
import { WorkdayNudges } from "@/app/ui/workday-nudges"
import { TodaySummaryPill } from "@/pages/dashboard"

export default function AppChrome() {
  return (
    <SidebarProvider>
      <AppShell />
      <Toaster />
      <ModalExitAnimator />
      <PreloadRouteChunks />
      <KonamiEasterEgg />
      <WorkdayNudges />
    </SidebarProvider>
  )
}

function AppShell() {
  const { setIsMobileOpen } = useSidebar()
  const { pathname } = useLocation()
  const isDashboard = pathname === "/marketing" || pathname === "/marketing/"
  const resolvedPathname = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname })

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      {/* min-w-0 lets wide tables scroll inside main instead of widening the page */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar onOpenMenu={() => setIsMobileOpen(true)} extra={isDashboard ? <TodaySummaryPill /> : undefined} />
        <main className="flex-1 overflow-y-auto bg-background">
          {/* Use the resolved path so a pending navigation does not remount the previous page. */}
          <div key={resolvedPathname} className="animate-in fade-in duration-500 motion-reduce:animate-none">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
