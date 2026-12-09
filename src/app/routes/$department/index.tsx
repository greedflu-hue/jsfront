import { createFileRoute, notFound } from "@tanstack/react-router"
import { UnderConstruction } from "@/shared/ui/under-construction"
import { DEPARTMENT_LABELS, isDepartment } from "@/shared/model/departments"

export const Route = createFileRoute("/$department/")({
  // Any single-segment URL lands here, so a typo like /brands would otherwise
  // render "brands Dashboard" — send unknown departments to the 404 page.
  beforeLoad: ({ params }) => {
    if (!isDepartment(params.department)) throw notFound()
  },
  component: DepartmentDashboard,
})

function DepartmentDashboard() {
  const { department } = Route.useParams()
  const label = DEPARTMENT_LABELS[department]

  return <UnderConstruction title={`${label} Dashboard`} />
}
