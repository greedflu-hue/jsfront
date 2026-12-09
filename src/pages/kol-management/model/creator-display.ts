import type { Creator } from "@/shared/api/creators"

// Platform strings come lower- or title-cased ("tiktok", "TikTok") — keyed
// lowercase. Anything outside this list shows as sent rather than dropped.
const PLATFORM_LABEL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "IG",
  tiktok: "TikTok",
  lemon8: "Lemon8",
  shopee: "Shopee",
}

export function platformLabel(platform: string): string {
  return PLATFORM_LABEL[platform.toLowerCase()] ?? platform
}

// GET /creators has no profile URL, so it's built from platform + handle —
// only where the handle alone reliably names the profile. Facebook's display
// name usually isn't its URL slug and Shopee has no handle-based shop URL, so
// those (and anything unknown) get no link rather than one to a stranger.
const PROFILE_URL: Record<string, (handle: string) => string> = {
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  instagram: (h) => `https://www.instagram.com/${h}`,
  lemon8: (h) => `https://www.lemon8-app.com/@${h}`,
}

/** The account's public profile, or null when it can't be built reliably. */
export function profileUrl(kol: Pick<Creator, "accountName" | "platform">): string | null {
  const build = PROFILE_URL[kol.platform.toLowerCase()]
  const handle = kol.accountName?.trim().replace(/^@/, "")
  if (!build || !handle || /\s/.test(handle)) return null
  return build(encodeURIComponent(handle))
}

export function tierLabel(tier: string | null): string {
  return tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : "—"
}

/** PICs across the account's active campaigns, each name once. */
export function picNames(kol: Creator): string[] {
  const names = kol.campaigns.filter((c) => c.isActive && c.picName).map((c) => c.picName!)
  return Array.from(new Set(names))
}
