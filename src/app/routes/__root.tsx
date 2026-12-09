import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRootRoute, HeadContent, Outlet, Scripts, useLocation, useRouterState } from "@tanstack/react-router"
import { AuthProvider } from "@/shared/lib/auth/auth-context"
import { RequireAuth } from "@/shared/lib/auth/require-auth"
import { Sidebar, SidebarProvider, useSidebar } from "@/widgets/sidebar"
import { Topbar } from "@/widgets/topbar"
import "@/index.css"
import { Toaster } from "@/shared/ui/toaster"
import { ModalExitAnimator } from "@/shared/ui/modal-exit-animator"
import { AuthLayout } from "@/app/ui/auth-layout"
import { PreloadRouteChunks } from "@/app/ui/preload-route-chunks"
import { KonamiEasterEgg } from "@/app/ui/konami-easter-egg"
import { WorkdayNudges } from "@/app/ui/workday-nudges"
import { NotFoundPage } from "@/pages/not-found"
import { TodaySummaryPill } from "@/pages/dashboard"

const queryClient = new QueryClient()

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { title: "JSW Monitoring Platform" },
    ],
    links: [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
  }),
  component: RootDocument,
  notFoundComponent: NotFoundPage,
})

// Auth pages render full-screen, without the app chrome around them.
const CHROME_FREE_PATHS = ["/login", "/register", "/auth/callback"]
// Login, Register and the sign-in callback share one card (see AuthLayout)
// so switching between them resizes it smoothly instead of swapping the
// whole page.
const AUTH_CARD_PATHS = ["/login", "/register", "/auth/callback"]

function RootDocument() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <div id="root">
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <RootLayout />
            </AuthProvider>
          </QueryClientProvider>
        </div>
        <Scripts />
      </body>
    </html>
  )
}

function RootLayout() {
  const { pathname } = useLocation()

  if (AUTH_CARD_PATHS.includes(pathname)) {
    return <AuthLayout pathname={pathname} />
  }
  if (CHROME_FREE_PATHS.includes(pathname)) {
    return <Outlet />
  }

  return (
    <RequireAuth>
      <SidebarProvider>
        <AppShell />
        <Toaster />
        <ModalExitAnimator />
        <PreloadRouteChunks />
        <KonamiEasterEgg />
        <WorkdayNudges />
      </SidebarProvider>
    </RequireAuth>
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
          {/* Keyed by the path that has finished loading (not the URL, which
              changes the moment you click) so the new page fades in once it's
              ready — keying by the URL remounted the previous page while the
              next one's code was still downloading, refetching its data. */}
          <div key={resolvedPathname} className="animate-in fade-in duration-500 motion-reduce:animate-none">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
