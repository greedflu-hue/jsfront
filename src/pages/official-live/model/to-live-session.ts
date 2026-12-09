import type { LiveSessionView } from "@/widgets/live-session-view"
import type { OfficialLiveSession } from "@/shared/api/official-live"
import { formatCurrency } from "@/shared/lib/format-currency"
import type { LivePlatform, LiveSession, LiveStatus } from "./types"

const PLATFORM_LABELS: Record<string, LivePlatform> = {
  shopee: "Shopee",
  tiktok: "TikTok",
  lazada: "Lazada",
}

const STATUS_LABELS: Record<string, LiveStatus> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
}

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

function pad2(n: number): string {
  return String(n).padStart(2, "0")
}

// entryDate ("YYYY-MM-DD") is the real date — startedAt/endedAt are null
// together for a booked-but-no-time-yet session, so the date shown can't
// come from them (see OfficialLiveSession's own comment). startedAt/endedAt
// carry a "Z" suffix, but jsw-sales-ops/core doesn't do a real UTC
// conversion here — the hours are already the intended display time. Read
// with UTC getters so the shown date/time doesn't shift with the viewer's
// local timezone.
function toDisplayFields(entryDate: string, startedAt: string | null, endedAt: string | null) {
  const d = new Date(`${entryDate}T00:00:00Z`)
  const date = `${d.getUTCDate()} ${MONTH_ABBR[d.getUTCMonth()]}`
  const time =
    startedAt && endedAt
      ? `${pad2(new Date(startedAt).getUTCHours())}:${pad2(new Date(startedAt).getUTCMinutes())} – ${pad2(new Date(endedAt).getUTCHours())}:${pad2(new Date(endedAt).getUTCMinutes())}`
      : "Time TBD"
  return { date, fullDate: entryDate, time }
}

export function toLiveSession(s: OfficialLiveSession): LiveSession {
  const { date, fullDate, time } = toDisplayFields(s.entryDate, s.startedAt, s.endedAt)
  const status = STATUS_LABELS[s.status] ?? "Scheduled"
  const rawRevenue = s.revenue ?? 0
  const revenue = s.revenue != null ? `฿${formatCurrency(s.revenue)}` : "—"

  return {
    id: s.id,
    date,
    fullDate,
    brand: s.brand,
    platform: PLATFORM_LABELS[s.platform.toLowerCase()] ?? (s.platform as LivePlatform),
    campaign: s.campaign,
    time,
    mc: s.mcName ?? "—",
    status,
    revenue,
    rawRevenue,
    // Scheduled sessions still need action; completed/cancelled ones are
    // done and belong in History (cancelled rows render dimmed there).
    section: status === "Scheduled" ? "needs_attention" : "history",
    remarks: s.remarks ?? undefined,
    lastUpdatedBy: s.updatedBy ?? undefined,
    lastUpdatedAt: s.updatedAt ?? undefined,
    // The list endpoint already carries the results a completed session
    // was filled with — surfaced here so "View Live Results" shows real
    // numbers instead of FillLiveResultsModal's placeholder defaults.
    performance: {
      totalRevenue: revenue,
      rawRevenue,
      viewers: s.viewers ?? undefined,
      avgViewDurationSec: s.avgViewDurationSec ?? undefined,
      commentRate: s.commentRate ?? undefined,
      tapThroughRatePreview: s.tapThroughRatePreview ?? undefined,
      tapThroughRate: s.tapThroughRate ?? undefined,
      orderRate: s.orderRate ?? undefined,
      mcCost: s.mcCost ?? undefined,
      remarks: s.remarks ?? undefined,
    },
  }
}

/** What the shared read-only LiveSessionViewModal shows for an Official Live session. */
export function toLiveSessionView(s: LiveSession): LiveSessionView {
  const perf = s.performance
  return {
    brand: s.brand,
    campaign: s.campaign,
    platform: s.platform,
    status: s.status,
    fullDate: s.fullDate,
    time: s.time,
    host: { label: "MC", value: s.mc },
    revenue: s.rawRevenue ?? perf?.rawRevenue ?? 0,
    cost: perf?.mcCost,
    costLabel: "MC cost",
    viewers: perf?.viewers,
    avgViewDurationSec: perf?.avgViewDurationSec,
    commentRate: perf?.commentRate,
    // Official Live only — Affiliate Live has no preview figure, so its view leaves this out and hides the card.
    tapThroughRatePreview: perf?.tapThroughRatePreview ?? null,
    tapThroughRate: perf?.tapThroughRate,
    orderRate: perf?.orderRate,
    remarks: s.remarks ?? perf?.remarks,
    cancellationReason: s.cancellationReason,
    updatedBy: s.lastUpdatedBy ?? perf?.lastUpdatedBy,
    updatedAt: s.lastUpdatedAt ?? perf?.lastUpdatedAt,
  }
}
