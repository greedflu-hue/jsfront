import { createFileRoute } from "@tanstack/react-router"
import { DataImportPage } from "@/pages/data-import"

export const Route = createFileRoute("/marketing/data-import")({
  component: DataImportPage,
})
