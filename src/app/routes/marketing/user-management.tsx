import { createFileRoute } from "@tanstack/react-router"
import { UserManagementPage } from "@/pages/user-management"

export const Route = createFileRoute("/marketing/user-management")({
  component: UserManagementPage,
})
