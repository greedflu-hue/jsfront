import { SearchX } from "lucide-react"
import { PageState, PageStateLayout, PageStateLink } from "@/shared/ui/page-state"
import { usePlayful } from "@/shared/lib/playful"
import { LostWanderer } from "./lost-wanderer"

/** Root notFoundComponent — any URL no route matches, shown inside the app shell. */
export function NotFoundPage() {
  const playful = usePlayful()
  return (
    <PageStateLayout>
      <PageState
        icon={SearchX}
        tone="muted"
        title="Page Not Found"
        description={`This link doesn't go anywhere — it may have been mistyped, or the page has moved.${
          playful ? " Someone's already out looking for it." : ""
        }`}
      >
        {playful && <LostWanderer />}
        <PageStateLink to="/marketing">Back to Dashboard</PageStateLink>
      </PageState>
    </PageStateLayout>
  )
}
