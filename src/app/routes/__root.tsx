import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRootRoute, HeadContent, Outlet, Scripts, useLocation } from "@tanstack/react-router"
import * as React from "react"
import { AuthProvider } from "@/shared/lib/auth/auth-context"
import { RequireAuth } from "@/shared/lib/auth/require-auth"
import "@/index.css"
import { AuthLayout } from "@/app/ui/auth-layout"
import { RoutePending } from "@/app/ui/route-pending"
import { NotFoundPage } from "@/pages/not-found"

const queryClient = new QueryClient()
const AppChrome = React.lazy(() => import("@/app/ui/app-chrome"))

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
      <React.Suspense fallback={<RoutePending />}>
        <AppChrome />
      </React.Suspense>
    </RequireAuth>
  )
}
