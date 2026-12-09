import { createFileRoute } from "@tanstack/react-router"
import { CreatorContentReportsPage } from "@/pages/creator-content-reports"

export const Route = createFileRoute("/marketing/creator-content-reports")({
  component: CreatorContentReportsPage,
})
