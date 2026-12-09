import { createFileRoute } from "@tanstack/react-router"
import { AffiliateLivePage } from "@/pages/affiliate-live"

export const Route = createFileRoute("/marketing/affiliate-live")({
  component: AffiliateLivePage,
})
