import { createFileRoute } from "@tanstack/react-router"
import { KolManagementPage } from "@/pages/kol-management"

export const Route = createFileRoute("/marketing/kol-management")({
  component: KolManagementPage,
})
