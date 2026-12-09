import { Construction } from "lucide-react"
import { PageState, PageStateLayout, PageStateLink } from "@/shared/ui/page-state"
import { ConstructionScene } from "@/shared/ui/construction-scene"
import { usePlayful } from "@/shared/lib/playful"

export function UnderConstruction({ title }: { title: string }) {
  const playful = usePlayful()
  return (
    <PageStateLayout title={title}>
      <PageState
        icon={Construction}
        visual={playful ? <ConstructionScene /> : undefined}
        title="Coming Soon"
        description="This dashboard is still being built. Marketing's dashboard is ready to use in the meantime."
      >
        <PageStateLink to="/marketing">Go to Marketing Dashboard</PageStateLink>
      </PageState>
    </PageStateLayout>
  )
}
