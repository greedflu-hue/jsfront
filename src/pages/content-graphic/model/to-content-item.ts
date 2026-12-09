import type { ContentGraphicItem } from "@/shared/api/content-graphic"
import type {
  ContentItem,
  ContentPlatform,
  ContentResults,
  ContentStatus,
} from "./types"
import { formatDayDate } from "@/shared/lib/iso-date"

// One backend code per display value — "tiktok" and "tiktok_reels" are
// genuinely different content types on the API, so they get distinct
// labels here instead of being collapsed into one "TikTok".
const PLATFORM_LABELS: Record<string, ContentPlatform> = {
  ig_facebook: "IG/Facebook",
  x: "X",
  tiktok: "TikTok",
  tiktok_reels: "TikTok/Reels",
}

// Reverse of PLATFORM_LABELS, for the Platform filter's server-side query param.
const PLATFORM_DISPLAY_TO_CODE: Record<string, string> = {
  "IG/Facebook": "ig_facebook",
  "X": "x",
  "TikTok": "tiktok",
  "TikTok/Reels": "tiktok_reels",
}

export function contentPlatformDisplayToCode(display: string): string {
  return PLATFORM_DISPLAY_TO_CODE[display] ?? display.toLowerCase()
}

const STATUSES: ContentStatus[] = [
  "In Plan", "Shooting", "Editing", "Brief AW", "Waiting for Approval", "Schedule", "Posted",
]

function asEnum<T extends string>(allowed: T[], value: string | null): T | undefined {
  return value != null && (allowed as string[]).includes(value) ? (value as T) : undefined
}

// Date-group header, same "Mon 5 Oct 2026" as Daily Sales'. postDate is a
// plain "YYYY-MM-DD", read as a local date.
function toDateGroup(postDate: string): string {
  return formatDayDate(postDate)
}

// views/views30d are BigInt columns on the backend, sent as strings — a
// bare `s + imprView` reducer (see content-graphic-page.tsx's totalsOf)
// would otherwise do string concatenation instead of addition once more
// than one row has a non-null value.
function parseViews(value: string | null): number | null {
  return value == null ? null : Number(value)
}

// Only worth building when the API actually sent at least one number —
// an all-undefined object would render identically to "no results yet"
// in ContentDetailModal, but leaving it undefined says that plainly.
function toResults(
  imprView: number | null,
  likes: number | null,
  comment: number | null,
  share: number | null,
  save: number | null,
): ContentResults | undefined {
  if (imprView == null && likes == null && comment == null && share == null && save == null) return undefined
  return {
    imprView: imprView ?? undefined,
    likes: likes ?? undefined,
    comment: comment ?? undefined,
    share: share ?? undefined,
    save: save ?? undefined,
  }
}

export function toContentItem(c: ContentGraphicItem): ContentItem {
  // No API field maps to the "short title" ContentItem.content is used as
  // in modal headers — contentName is the closest real equivalent.
  const content = c.contentName ?? c.campaign ?? "Untitled"

  return {
    id: c.id,
    dateGroup: toDateGroup(c.postDate),
    fullDate: c.postDate,
    brand: c.brand,
    campaign: c.campaign ?? "",
    // Pillar/format are free text on the API (see types.ts) — passed through
    // as-is rather than filtered against the form's option list.
    contentPillar: c.contentPillar ?? undefined,
    platform: PLATFORM_LABELS[c.platform.toLowerCase()] ?? (c.platform as ContentPlatform),
    format: c.format ?? undefined,
    content,
    contentName: c.contentName ?? undefined,
    linkToPost: c.postLink ?? undefined,
    remarks: c.remarks ?? undefined,
    status: asEnum(STATUSES, c.status),
    hasAds: c.hasAds,
    lastUpdatedBy: c.updatedBy ?? undefined,
    lastUpdatedAt: c.updatedAt ?? undefined,
    resultsEndOfPeriod: toResults(parseViews(c.views), c.likes, c.comments, c.shares, c.saves),
    results30Days: toResults(parseViews(c.views30d), c.likes30d, c.comments30d, c.shares30d, c.saves30d),
    resultsUnlockAt: c.resultsUnlockAt ?? undefined,
  }
}

// postLink is free text from the content team — often pasted without a
// scheme ("tiktok.com/@…"), which an <a href> would treat as a relative
// path on this app instead of the external post.
export function toPostHref(link: string): string {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`
}
