import { createFileRoute } from "@tanstack/react-router"
import { KalodataTestPage } from "@/pages/kalodata-test"

export const Route = createFileRoute("/kalodata-test")({
  component: KalodataTestPage,
})
