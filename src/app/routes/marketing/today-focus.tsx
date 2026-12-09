import { createFileRoute } from "@tanstack/react-router"
import { TodayFocusPage } from "@/pages/today-focus"

export const Route = createFileRoute("/marketing/today-focus")({
  component: TodayFocusPage,
})
