// The known values double as the form/filter's default options, but the
// API sends whatever the content team typed in their Excel calendar
// ("Promotion", "Skincare", "Carousel", …) — `string & {}` keeps those
// displayable instead of collapsing them to "—", without losing autocomplete.
export type ContentPillar =
  | "Selling Content"
  | "Product Review"
  | "Trend Adaptive"
  | "Education"
  | "Lifestyle"
  | (string & {})
export type ContentPlatform = "TikTok" | "TikTok/Reels" | "IG/Facebook" | "X"
export type ContentFormat =
  | "Image"
  | "Short Video"
  | "Infographic"
  | "Long Article"
  | "Short Article"
  | (string & {})
export type ContentStatus =
  | "In Plan"
  | "Shooting"
  | "Editing"
  | "Brief AW"
  | "Waiting for Approval"
  | "Schedule"
  | "Posted"

export interface ContentResults {
  imprView?: number
  likes?: number
  comment?: number
  share?: number
  save?: number
}

/** Engagement has no manual input — it's always derived from the other fields. */
export function calculateEngagement(results?: ContentResults): number {
  if (!results) return 0
  return (results.likes ?? 0) + (results.comment ?? 0) + (results.share ?? 0) + (results.save ?? 0)
}

export interface ContentItem {
  id: string
  dateGroup: string
  fullDate: string
  brand: string
  campaign: string
  // Real content-calendar rows are routinely missing these — the content
  // team hasn't filled them in yet — so they're optional, not defaulted
  // to some made-up value that would misrepresent the data.
  contentPillar?: ContentPillar
  platform: ContentPlatform
  format?: ContentFormat
  content: string
  contentName?: string
  linkToPost?: string
  remarks?: string
  status?: ContentStatus
  hasAds: boolean
  resultsEndOfPeriod?: ContentResults
  results30Days?: ContentResults
  /** ISO timestamp from which the 30-day results can be filled in. */
  resultsUnlockAt?: string
  lastUpdatedBy?: string
  lastUpdatedAt?: string
}
