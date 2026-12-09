import { createFileRoute } from "@tanstack/react-router"
import { OfficialLivePage } from "@/pages/official-live"

export const Route = createFileRoute("/marketing/official-live")({
  component: OfficialLivePage,
})
