import { createFileRoute } from "@tanstack/react-router"
import { ContentGraphicPage } from "@/pages/content-graphic"

export const Route = createFileRoute("/marketing/content-graphic")({
  component: ContentGraphicPage,
})
