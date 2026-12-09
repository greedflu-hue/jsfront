import * as React from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { useBrandName, useBrandCodes } from "@/shared/model/brands"
import { CREATOR_REPORTS_TABS } from "../model/types"
import { SpecialAffiliateCreatorsView } from "./special-affiliate-creators-view"
import { TopKolsView } from "./top-kols-view"
import { TopBarterView } from "./top-barter-view"
import { TopVideosView } from "./top-videos-view"
import { TopPostsView } from "./top-posts-view"
import { SlidingIndicator, useSlidingIndicator } from "@/shared/ui/sliding-indicator"
import { FadeIn } from "@/shared/ui/fade-in"

export function CreatorContentReportsPage() {
  const brandName = useBrandName()
  // Brands come from GET /brands; until the user picks one, show the first.
  const brandOptions = useBrandCodes(true)
  const [pickedBrand, setSelectedBrand] = React.useState<string | null>(null)
  const selectedBrand = pickedBrand ?? brandOptions[0] ?? ""
  const [activeTab, setActiveTab] = React.useState<string>("special_affiliate")
  const tabsRef = React.useRef<HTMLDivElement>(null)
  const tabIndicator = useSlidingIndicator(tabsRef, '[data-active="true"]', [activeTab])

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Header section matching Figma */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
            Creator & Content Reports
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Creators and content — switch using the tabs above
          </p>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Brand Selector */}
          <Select value={selectedBrand} onValueChange={(val) => val && setSelectedBrand(val)}>
            <SelectTrigger className="h-9 min-w-[90px] gap-2 rounded-lg border-border bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-muted/50">
              <SelectValue>{(val: string) => (val ? `Brand: ${brandName(val)}` : "Brand: …")}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end" className="min-w-[110px]">
              {brandOptions.map((b) => (
                <SelectItem key={b} value={b}>
                  {brandName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabs navigation bar */}
      <div ref={tabsRef} className="relative flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-muted/25 p-1.5">
        <SlidingIndicator box={tabIndicator} className="rounded-lg bg-primary shadow-xs shadow-primary/25" />
        {CREATOR_REPORTS_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              data-active={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative z-10 flex h-9 cursor-pointer items-center rounded-lg px-4 text-xs font-bold transition-colors active:scale-[0.98] ${
                isActive
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-xs"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content — fades when switching tabs */}
      <FadeIn key={activeTab}>
        {activeTab === "special_affiliate" && (
          <SpecialAffiliateCreatorsView brand={selectedBrand} />
        )}
        {activeTab === "top_paid_kols" && (
          <TopKolsView brand={selectedBrand} />
        )}
        {activeTab === "top_barter" && (
          <TopBarterView brand={selectedBrand} />
        )}
        {activeTab === "top_official_videos" && (
          <TopVideosView brand={selectedBrand} />
        )}
        {activeTab === "top_official_posts" && (
          <TopPostsView brand={selectedBrand} />
        )}
      </FadeIn>
    </div>
  )
}
