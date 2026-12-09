import { createFileRoute } from "@tanstack/react-router"
import { DailySalesPage } from "@/pages/daily-sales"

export const Route = createFileRoute("/marketing/daily-sales")({
  component: DailySalesPage,
})
