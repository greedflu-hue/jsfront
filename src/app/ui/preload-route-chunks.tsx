import * as React from "react"
import { useRouter } from "@tanstack/react-router"

const START_DELAY_MS = 1500

// Once the first page has settled, download every other page's code in the
// background, one route at a time while the browser is idle. Clicking a
// link then never waits on code — you land straight on the real page in
// its own loading state (header, filters, skeleton rows) instead of the
// generic RoutePending fallback.
//
// Code only: loadRouteChunk fetches the route's split component, it
// doesn't run loaders, and pages fetch their data with React Query when
// they mount — so no API request is made ahead of time.
export function PreloadRouteChunks() {
  const router = useRouter()

  React.useEffect(() => {
    let cancelled = false
    // Safari has no requestIdleCallback — a short timeout is close enough.
    const idle = (fn: () => void) =>
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(fn, { timeout: 2000 })
        : setTimeout(fn, 200)

    const routes = Object.values(router.routesById)
    const loadNext = async (i: number) => {
      if (cancelled || i >= routes.length) return
      try {
        await router.loadRouteChunk(routes[i])
      } catch {
        // A failed prefetch just means that page loads its code on click, as before.
      }
      idle(() => void loadNext(i + 1))
    }

    const start = window.setTimeout(() => idle(() => void loadNext(0)), START_DELAY_MS)
    return () => {
      cancelled = true
      window.clearTimeout(start)
    }
  }, [router])

  return null
}
