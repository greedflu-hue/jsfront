import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchOfficialLiveSessions, type OfficialLiveSession } from "@/shared/api/official-live"
import { fetchAffiliateLiveSessions, type AffiliateLiveSession } from "@/shared/api/affiliate-live"
import { fetchPromotionCampaigns } from "@/shared/api/promotion-campaigns"
import { MAX_PAGE_LIMIT } from "@/shared/api/pagination"

export interface AgendaEvent {
  id: string
  brand: string
  /** "HH:MM", or null for a session with no start time yet. */
  time: string | null
  /** "HH:MM" end, or null when the session has no end time. */
  endTime: string | null
  kind: "Official Live" | "Affiliate Live"
  title: string
  platform: string
  status: string
}

export interface AgendaPromotion {
  id: string
  brand: string
  name: string
  platform: string | null
  detail: string | null
  timeSlot: string | null
}

// Live timestamps carry a "Z" but the hours are the intended display time
// (see OfficialLiveSession's note), so read them with UTC getters. null
// means a booked-but-no-time-yet session (see OfficialLiveSession's own
// comment) — not an epoch date to detect, startedAt is genuinely null then.
function timeOf(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`
}

function platformLabel(p: string): string {
  return p.toLowerCase() === "tiktok" ? "TikTok" : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
}

function toEvent(s: OfficialLiveSession | AffiliateLiveSession, kind: AgendaEvent["kind"]): AgendaEvent {
  const creator = "creatorAccountName" in s ? s.creatorAccountName : null
  return {
    id: `${kind}-${s.id}`,
    brand: s.brand,
    time: timeOf(s.startedAt),
    endTime: timeOf(s.endedAt),
    kind,
    title: s.campaign || creator || "Untitled Live",
    platform: platformLabel(s.platform),
    status: s.status,
  }
}

/**
 * Every brand's lives and running promotions for one day (YYYY-MM-DD) —
 * the all-brand version of the brand detail view's Today's Event /
 * Promotion of the Day cards. Built from the list endpoints the Official
 * Live, Affiliate Live and Promotions pages already use, since
 * GET /today-focus has no events/promotions of its own. Waits until
 * `date` is known (the page's "today" comes from the server).
 */
export function useDayAgenda(date: string | undefined) {
  const enabled = Boolean(date)
  const range = { startDate: date, endDate: date }

  const official = useQuery({
    queryKey: ["official-live", range],
    queryFn: () => fetchOfficialLiveSessions(range),
    enabled,
    placeholderData: keepPreviousData,
  })
  const affiliate = useQuery({
    queryKey: ["affiliate-live", range],
    queryFn: () => fetchAffiliateLiveSessions(range),
    enabled,
    placeholderData: keepPreviousData,
  })
  // `date` returns campaigns running on that day (promoDate…promoDateEnd
  // overlap), so the server does the cut — one page of the max size is
  // plenty for a single day's promotions.
  const promoParams = { date, limit: MAX_PAGE_LIMIT }
  const promos = useQuery({
    queryKey: ["promotion-campaigns", promoParams],
    queryFn: () => fetchPromotionCampaigns(promoParams),
    enabled,
    placeholderData: keepPreviousData,
  })

  const events: AgendaEvent[] = [
    ...(official.data ?? []).map((s) => toEvent(s, "Official Live")),
    ...(affiliate.data ?? []).map((s) => toEvent(s, "Affiliate Live")),
  ]
    // A cancelled live isn't happening — leave it off the day's agenda.
    // Backend's LiveStatus enum is lowercase ("cancelled"), not "Cancelled".
    .filter((e) => e.status !== "cancelled")
    .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99") || a.brand.localeCompare(b.brand))

  const promotions: AgendaPromotion[] = date
    ? (promos.data?.data ?? [])
        .map((p) => ({
          id: p.id,
          brand: p.brand,
          name: p.campaignName || "Promotion",
          platform: p.platform ? platformLabel(p.platform) : null,
          detail: p.discountDetail,
          timeSlot: p.timeSlot,
        }))
        .sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name))
    : []

  return {
    events,
    promotions,
    isEventsLoading: !enabled || official.isLoading || affiliate.isLoading,
    isPromotionsLoading: !enabled || promos.isLoading,
    // Still showing the previous day's list while the new day loads.
    isEventsStale: official.isPlaceholderData || affiliate.isPlaceholderData,
    isPromotionsStale: promos.isPlaceholderData,
    eventsError: official.error ?? affiliate.error,
    promotionsError: promos.error,
    retryEvents: () => {
      if (official.error) official.refetch()
      if (affiliate.error) affiliate.refetch()
    },
    retryPromotions: () => promos.refetch(),
  }
}
