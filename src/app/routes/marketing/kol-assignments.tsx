import { createFileRoute } from "@tanstack/react-router"

import { KolAssignmentsPage } from "@/pages/kol-assignments"

export const Route = createFileRoute("/marketing/kol-assignments")({
  component: KolAssignmentsPage,
})
