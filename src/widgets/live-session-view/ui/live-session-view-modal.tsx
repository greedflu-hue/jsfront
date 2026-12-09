import * as React from "react"
import { CalendarDays, Clock, Mic, UserRound, X } from "lucide-react"
import { brandTheme, brandBadgeLabel } from "@/shared/lib/brand-theme"
import { formatCurrency } from "@/shared/lib/format-currency"
import { formatTimeRange } from "@/shared/lib/format-time-range"
import { StatusPill } from "@/shared/ui/status-pill"
import { formatDateTime, formatDayDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useBrandName } from "@/shared/model/brands"

/**
 * What the read-only view shows for one live session — a neutral shape so
 * Official Live and Affiliate Live can each map their own session type in.
 */
export interface LiveSessionView {
  brand: string
  campaign: string
  platform: string
  status: string
  /** "YYYY-MM-DD"; a Scheduled row with no startedAt maps to "1970-01-01". */
  fullDate?: string
  time: string
  /** Who runs the live — the MC on Official Live, the creator on Affiliate Live. */
  host: { label: "MC" | "Creator"; value: string }
  /** Extra header tag, e.g. Paid / Unpaid on Affiliate Live. */
  tag?: string
  revenue: number
  /** What the live cost — MC cost on Official Live, creator cost on Affiliate Live. */
  cost?: number
  costLabel: string
  viewers?: number
  avgViewDurationSec?: number
  commentRate?: number
  /** Tap-through on the live's preview card. Left undefined (not null) where the source has no such figure, which hides the card. */
  tapThroughRatePreview?: number | null
  tapThroughRate?: number
  orderRate?: number
  remarks?: string
  cancellationReason?: string
  /** Who last saved this session and when — shown in the footer, like the tables' Updated By column. */
  updatedBy?: string
  updatedAt?: string
}


// A good return on the live's cost — same 3.0x bar FillLiveResultsModal colors by.
const GOOD_ROAS = 3

function formatFullDate(session: LiveSessionView): string {
  // A Scheduled row with no startedAt yet maps to "1970-01-01".
  if (!session.fullDate || session.fullDate < "1971-01-01") return "Not set"
  return formatDayDate(session.fullDate)
}

function formatDuration(sec?: number): string {
  if (sec == null) return "—"
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

// Missing results show as "—", never as made-up defaults — unlike the fill
// form, which pre-fills placeholders like "2.1" for empty fields.
const formatPercent = (v?: number) => (v == null ? "—" : `${v}%`)
const formatCount = (v?: number) => (v == null ? "—" : v.toLocaleString())

function InfoItem({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="truncate text-xs font-bold text-foreground">{value}</div>
      </div>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-foreground">{value}</div>
    </div>
  )
}

interface LiveSessionViewModalProps {
  session: LiveSessionView | null
  onClose: () => void
}

/** Read-only view of one live session — schedule details, and its results once Completed. */
export function LiveSessionViewModal({ session, onClose }: LiveSessionViewModalProps) {
  const brandName = useBrandName()
  useEscapeKey(session !== null, onClose)
  if (!session) return null

  const theme = brandTheme(session.brand)
  const { revenue, cost, remarks } = session
  const roas = cost != null && cost > 0 ? revenue / cost : null

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border/80 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold text-white shadow-xs ${theme.badge}`}
            >
              {brandBadgeLabel(session.brand)}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold tracking-tight text-foreground">{session.campaign || "Untitled Live"}</h3>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span>
                  {brandName(session.brand)} · {session.platform}
                </span>
                {session.tag && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] leading-none font-bold text-muted-foreground">
                    {session.tag}
                  </span>
                )}
                <StatusPill status={session.status} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="group/icon flex size-7.5 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          {/* Schedule */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <InfoItem icon={CalendarDays} label="Date" value={formatFullDate(session)} />
            <InfoItem icon={Clock} label="Time" value={formatTimeRange(session.time)} />
            <InfoItem
              icon={session.host.label === "MC" ? Mic : UserRound}
              label={session.host.label}
              value={session.host.value}
            />
          </div>

          {session.status === "Scheduled" ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
              Results will show here once this live is completed.
            </div>
          ) : session.status === "Cancelled" ? (
            <div className="rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Cancellation reason
              </div>
              <p className="mt-1 text-xs text-foreground">
                {session.cancellationReason ?? "No reason recorded"}
              </p>
            </div>
          ) : (
            <>
              {/* Money: revenue leads, then what it cost and the return */}
              <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Revenue</div>
                <div className="mt-0.5 text-[26px] leading-tight font-extrabold tracking-tight text-foreground">
                  ฿{formatCurrency(revenue)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {session.costLabel}
                    </div>
                    <div className="text-sm font-bold text-foreground">
                      {cost != null ? `฿${formatCurrency(cost)}` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">ROAS</div>
                    <div
                      className={`text-sm font-bold ${
                        roas == null
                          ? "text-muted-foreground"
                          : roas >= GOOD_ROAS
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {roas != null ? `${roas.toFixed(2)}x` : "—"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Audience & engagement */}
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Audience & engagement
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <Metric label="Viewers" value={formatCount(session.viewers)} />
                  <Metric label="Avg. Watch Time" value={formatDuration(session.avgViewDurationSec)} />
                  <Metric label="Comment Rate" value={formatPercent(session.commentRate)} />
                  {session.tapThroughRatePreview !== undefined && (
                    <Metric label="Tap-Through Preview" value={formatPercent(session.tapThroughRatePreview ?? undefined)} />
                  )}
                  <Metric label="Tap-Through Rate" value={formatPercent(session.tapThroughRate)} />
                  <Metric label="Order Rate" value={formatPercent(session.orderRate)} />
                </div>
              </div>
            </>
          )}

          {/* Remarks — shown in every status (notes can be added while a live
              is still scheduled), with a dash when there are none. */}
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Remarks
            </div>
            <p className="whitespace-pre-line rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 text-xs leading-relaxed text-foreground">
              {remarks || "—"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/80 bg-muted/10 px-6 py-3.5">
          {session.updatedBy ? (
            <p className="min-w-0 truncate text-[11px] text-muted-foreground">
              Updated by <span className="font-semibold text-foreground">{session.updatedBy}</span>
              {session.updatedAt && <> · {formatDateTime(session.updatedAt)}</>}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
