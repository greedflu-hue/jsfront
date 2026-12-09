import { createRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"
import { RoutePending } from "./ui/route-pending"

export function getRouter() {
  return createRouter({
    routeTree,
    // Every page is its own code-split chunk (TanStack Start's
    // autoCodeSplitting), fetched the first time you open it. Start that
    // fetch when a link is hovered/focused so it's usually done by the click.
    defaultPreload: "intent",
    // If the chunk still isn't there (slow network), swap to a skeleton
    // after 200 ms instead of leaving the previous page up under the new
    // URL — and keep it 300 ms minimum so it doesn't just flash.
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 200,
    defaultPendingMinMs: 300,
  })
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
