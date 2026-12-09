import { createFileRoute } from "@tanstack/react-router"
import { MonthlyReportPage } from "@/pages/monthly-report"

export const Route = createFileRoute("/marketing/monthly-report")({
  component: MonthlyReportPage,
})
