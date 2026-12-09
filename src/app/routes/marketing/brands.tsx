import { createFileRoute } from "@tanstack/react-router"
import { BrandsPage } from "@/pages/brands"

export const Route = createFileRoute("/marketing/brands")({
  component: BrandsPage,
})
