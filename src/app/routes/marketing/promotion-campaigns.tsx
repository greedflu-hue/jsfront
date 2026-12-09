import { createFileRoute } from "@tanstack/react-router"
import { PromotionCampaignsPage } from "@/pages/promotion-campaigns"

export const Route = createFileRoute("/marketing/promotion-campaigns")({
  component: PromotionCampaignsPage,
})
