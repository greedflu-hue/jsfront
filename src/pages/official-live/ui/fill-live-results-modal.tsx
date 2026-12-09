import * as React from "react"
import { X, Ban, Wallet, Coins, TrendingUp, TrendingDown, Check } from "lucide-react"
import { formatTimeRange } from "@/shared/lib/format-time-range"
import { formatCurrency } from "@/shared/lib/format-currency"
import { formatDateTime } from "@/shared/lib/iso-date"
import type { LiveSession, LivePerformanceMetrics, LiveStatus } from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"
import { useBrandName } from "@/shared/model/brands"

interface FillLiveResultsModalProps {
  isOpen: boolean
  session: LiveSession | null
  onClose: () => void
  onSave: (session: LiveSession) => void
}

const STATUS_BADGE_CLASSES: Record<LiveStatus, string> = {
  Scheduled: "bg-blue-600 text-white shadow-xs",
  Completed: "bg-emerald-600 text-white shadow-xs",
  Cancelled: "bg-muted text-muted-foreground font-semibold",
}

function FillLiveResultsModalContent({
  session,
  onClose,
  onSave,
}: {
  session: LiveSession
  onClose: () => void
  onSave: (session: LiveSession) => void
}) {
  const brandName = useBrandName()
  const perf = session.performance
  const isReadOnly = session.status !== "Scheduled"
  const isCancelled = session.status === "Cancelled"
  const isCompleted = session.status === "Completed"

  // Initial state from session / performance — "" wherever the API didn't
  // send a value, same as AffiliateResultsModal: it reads as "—" in the
  // read-only view and as an empty input in the fill form, never as a
  // made-up number passed off as real data.
  const toInput = (value: number | undefined) => (value != null ? value.toString() : "")

  const [revenue, setRevenue] = React.useState<string>(
    perf?.rawRevenue != null
      ? formatCurrency(perf.rawRevenue)
      : session.rawRevenue != null
        ? formatCurrency(session.rawRevenue)
        : ""
  )

  const [viewers, setViewers] = React.useState<string>(
    (perf?.viewers ?? perf?.totalViewers)?.toLocaleString() ?? ""
  )

  const [avgViewDuration, setAvgViewDuration] = React.useState<string>(toInput(perf?.avgViewDurationSec))

  const [commentRate, setCommentRate] = React.useState<string>(toInput(perf?.commentRate))

  const [tapThroughRatePreview, setTapThroughRatePreview] = React.useState<string>(
    toInput(perf?.tapThroughRatePreview)
  )

  const [tapThroughRate, setTapThroughRate] = React.useState<string>(toInput(perf?.tapThroughRate))

  const [orderRate, setOrderRate] = React.useState<string>(toInput(perf?.orderRate))

  const [mcCost, setMcCost] = React.useState<string>(toInput(perf?.mcCost))

  const schedulingNote = session.remarks || session.notes || ""

  const [remarks, setRemarks] = React.useState<string>(
    perf?.remarks || ""
  )

  const lastUpdatedBy =
    session.lastUpdatedBy || perf?.lastUpdatedBy
  const lastUpdatedAt =
    session.lastUpdatedAt || perf?.lastUpdatedAt

  const revenueNum = Number(revenue.replace(/,/g, "")) || 0
  const mcCostNum = Number(mcCost.replace(/,/g, "")) || 0
  const roas = mcCostNum > 0 ? revenueNum / mcCostNum : 0
  const isGoodRoas = roas >= 3.0

  const displayStat = (value: string, suffix: string = "") => (value !== "" ? `${value}${suffix}` : "—")
  // An empty field is saved as "not filled in", not as 0.
  const toNumber = (value: string) => (value.trim() !== "" ? Number(value.replace(/,/g, "")) : undefined)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const rawRevNum = Number(revenue.replace(/,/g, "")) || 0
    const rawViewersNum = toNumber(viewers)

    const updatedPerf: LivePerformanceMetrics = {
      totalRevenue: `฿${formatCurrency(rawRevNum)}`,
      rawRevenue: rawRevNum,
      viewers: rawViewersNum,
      totalViewers: rawViewersNum,
      avgViewDurationSec: toNumber(avgViewDuration),
      commentRate: toNumber(commentRate),
      tapThroughRatePreview: toNumber(tapThroughRatePreview),
      tapThroughRate: toNumber(tapThroughRate),
      orderRate: toNumber(orderRate),
      mcCost: toNumber(mcCost),
      schedulingNote: schedulingNote || undefined,
      remarks,
    }

    const updatedSession: LiveSession = {
      ...session,
      status: "Completed",
      revenue: `฿${formatCurrency(rawRevNum)}`,
      rawRevenue: rawRevNum,
      section: "history",
      performance: updatedPerf,
    }

    onSave(updatedSession)
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([revenue, viewers, avgViewDuration, commentRate, tapThroughRate, orderRate, mcCost, remarks], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[550px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border/80 px-6 py-4">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">
              {session.date} &middot; {brandName(session.brand)} &middot; {session.platform} &middot; {formatTimeRange(session.time)}
            </p>
            <h3 className="mb-2 text-base font-bold text-foreground">
              {isReadOnly ? "Live Results" : "Fill Live Results"}
            </h3>
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE_CLASSES[session.status]}`}
              >
                {session.status}
              </span>
              <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                MC: {session.mc}
              </span>
            </div>
            {isCompleted && lastUpdatedBy && (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Last updated by {lastUpdatedBy} &middot; {lastUpdatedAt && formatDateTime(lastUpdatedAt)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={guard.requestClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground shrink-0"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4.5">
          {isCancelled ? (
            <div className="flex flex-col items-center gap-2.5 px-5 py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Ban className="size-5.5" />
              </div>
              <p className="text-sm font-bold text-foreground">This session was cancelled</p>
              {session.cancellationReason && (
                <p className="max-w-[360px] text-xs leading-relaxed text-muted-foreground">
                  {session.cancellationReason}
                </p>
              )}
            </div>
          ) : isCompleted ? (
            <>
              {/* Money story: MC Cost → Revenue → ROAS */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="flex flex-col gap-2 rounded-xl border border-border p-3.5">
                  <div className="flex size-7.5 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Coins className="size-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">MC Cost</p>
                    <p className="text-[19px] font-extrabold tracking-tight text-foreground">฿{formatCurrency(mcCostNum)}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 rounded-xl border border-border p-3.5">
                  <div className="flex size-7.5 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">
                    <Wallet className="size-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">Revenue</p>
                    <p className="text-[19px] font-extrabold tracking-tight text-foreground">฿{formatCurrency(revenueNum)}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 rounded-xl border border-border p-3.5">
                  <div
                    className={`flex size-7.5 items-center justify-center rounded-lg ${
                      isGoodRoas
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
                    }`}
                  >
                    {isGoodRoas ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">ROAS</p>
                    <p
                      className={`text-[19px] font-extrabold tracking-tight ${
                        isGoodRoas ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {roas.toFixed(2)}x
                    </p>
                  </div>
                </div>
              </div>

              {/* Engagement & conversion stat sheet */}
              <div>
                <p className="mb-2 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Engagement &amp; Conversion
                </p>
                <div className="overflow-hidden rounded-xl border border-border">
                  <div className="grid grid-cols-3 divide-x divide-border">
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">Viewers</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(viewers)}</p>
                    </div>
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground leading-snug">Avg. View Duration</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(avgViewDuration, " sec")}</p>
                    </div>
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">Comment Rate</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(commentRate, "%")}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground leading-snug">Tap-Through (LIVE Preview)</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(tapThroughRatePreview, "%")}</p>
                    </div>
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">Tap-Through Rate</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(tapThroughRate, "%")}</p>
                    </div>
                    <div className="p-3">
                      <p className="mb-1 text-[10px] font-semibold text-muted-foreground">Order Rate</p>
                      <p className="text-sm font-bold text-foreground">{displayStat(orderRate, "%")}</p>
                    </div>
                  </div>
                </div>
              </div>

              {remarks && (
                <div>
                  <p className="mb-2 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">Remarks</p>
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-foreground">
                    {remarks}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Note from Scheduling (READ-ONLY) */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <label className="text-[11px] font-semibold text-foreground">
                    Note from Scheduling
                  </label>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    READ-ONLY
                  </span>
                </div>
                <div className="rounded-[10px] border border-border bg-muted/30 p-3 text-xs text-foreground">
                  {schedulingNote || <span className="text-muted-foreground">No note</span>}
                </div>
              </div>

              {/* Financials */}
              <div>
                <p className="mb-2.5 border-b border-border pb-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Financials
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                      Revenue (฿)
                    </label>
                    <input
                      type="text"
                      value={revenue}
                      onChange={(e) => setRevenue(e.target.value)}
                      placeholder="12,022"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <label className="text-[11px] font-semibold text-foreground">
                        MC Cost (฿)
                      </label>
                      <span className="rounded bg-[#fef3c7] dark:bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-bold text-[#b45309] dark:text-amber-400">
                        OPEN
                      </span>
                    </div>
                    <input
                      type="text"
                      value={mcCost}
                      onChange={(e) => setMcCost(e.target.value)}
                      placeholder="0"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Engagement */}
              <div>
                <p className="mb-2.5 border-b border-border pb-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Engagement
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                      Viewers
                    </label>
                    <input
                      type="text"
                      value={viewers}
                      onChange={(e) => setViewers(e.target.value)}
                      placeholder="1,576"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground leading-snug">
                      Avg. Duration (sec)
                    </label>
                    <input
                      type="text"
                      value={avgViewDuration}
                      onChange={(e) => setAvgViewDuration(e.target.value)}
                      placeholder="48"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                      Comment Rate (%)
                    </label>
                    <input
                      type="text"
                      value={commentRate}
                      onChange={(e) => setCommentRate(e.target.value)}
                      placeholder="2.1"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Conversion */}
              <div>
                <p className="mb-2.5 border-b border-border pb-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Conversion
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground leading-snug">
                      Tap-Through, LIVE Preview (%)
                    </label>
                    <input
                      type="text"
                      value={tapThroughRatePreview}
                      onChange={(e) => setTapThroughRatePreview(e.target.value)}
                      placeholder="6.4"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                      Tap-Through Rate (%)
                    </label>
                    <input
                      type="text"
                      value={tapThroughRate}
                      onChange={(e) => setTapThroughRate(e.target.value)}
                      placeholder="4.8"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                      Order Rate (%)
                    </label>
                    <input
                      type="text"
                      value={orderRate}
                      onChange={(e) => setOrderRate(e.target.value)}
                      placeholder="3.0"
                      className="h-9 w-full rounded-[10px] border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-foreground">
                  Remarks
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. rained heavily during live, sales dropped"
                  className="w-full rounded-[10px] border border-border bg-card p-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                />
              </div>
            </>
          )}
        </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 px-6 py-4">
            <button
              type="button"
              onClick={guard.requestClose}
              className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
            >
              {isReadOnly ? "Close" : "Cancel"}
            </button>
            {!isReadOnly && (
              <button
                type="submit"
                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
              >
                <Check className="size-3.5 stroke-[2.5]" />
                Save as Completed
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export function FillLiveResultsModal(props: FillLiveResultsModalProps) {
  if (!props.isOpen || !props.session) return null
  return (
    <FillLiveResultsModalContent
      key={props.session.id}
      session={props.session}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
