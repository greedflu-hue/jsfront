import { createFileRoute, notFound } from "@tanstack/react-router"
import { UserManagementPage } from "@/pages/user-management"
import { isDepartment } from "@/shared/model/departments"

// User Management isn't tied to a department — this route only lets an
// admin open it from any department's sidebar without the sidebar
// switching back to Marketing. Marketing keeps its own static route.
export const Route = createFileRoute("/$department/user-management")({
  beforeLoad: ({ params }) => {
    if (!isDepartment(params.department)) throw notFound()
  },
  component: UserManagementPage,
})
