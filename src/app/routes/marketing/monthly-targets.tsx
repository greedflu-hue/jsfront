import { createFileRoute } from "@tanstack/react-router"
import { MonthlyTargetsPage } from "@/pages/monthly-targets"

export const Route = createFileRoute("/marketing/monthly-targets")({
  component: MonthlyTargetsPage,
})
