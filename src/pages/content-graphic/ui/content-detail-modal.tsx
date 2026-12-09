import { X, Pencil, Image as ImageIcon, TrendingUp, Layers } from "lucide-react"
import type { ContentItem, ContentResults, ContentStatus } from "../model/types"
import { calculateEngagement } from "../model/types"
import { toPostHref } from "../model/to-content-item"
import { formatShortDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useBrandName } from "@/shared/model/brands"

interface ContentDetailModalProps {
  isOpen: boolean
  item: ContentItem | null
  onClose: () => void
  /** Shows an Edit Content button when given — left out while the page is view-only. */
  onEdit?: (item: ContentItem) => void
}

const FIELD_DOTS: Record<string, string> = {
  contentPillar: "#8b5cf6",
  platform: "#06b6d4",
  format: "#f97316",
}

// Where each status sits in the content pipeline — done, in progress, or
// waiting on someone else — rather than one fixed color for every status.
const STATUS_DOT: Record<ContentStatus, string> = {
  Posted: "#10b981",
  Schedule: "#10b981",
  "Waiting for Approval": "#f59e0b",
  "Brief AW": "#f59e0b",
  "In Plan": "#3b82f6",
  Shooting: "#3b82f6",
  Editing: "#3b82f6",
}

function StatCard({ dot, label, value }: { dot: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs transition-all hover:border-primary/30">
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full" style={{ backgroundColor: dot }} />
        <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
          {label}
        </span>
      </div>
      <p className="mt-2 text-lg font-bold text-foreground">{value}</p>
    </div>
  )
}

function num(v?: number) {
  return v?.toLocaleString() ?? "0"
}

function engagementRate(results?: ContentResults): string {
  if (!results?.imprView) return "0.0"
  return ((calculateEngagement(results) / results.imprView) * 100).toFixed(1)
}

export function ContentDetailModal({ isOpen, item, onClose, onEdit }: ContentDetailModalProps) {
  const brandName = useBrandName()
  useEscapeKey(isOpen, onClose)
  if (!isOpen || !item) return null

  const formattedDate = formatShortDate(item.fullDate)

  const eop = item.resultsEndOfPeriod
  const last30 = item.results30Days
  // Empty 30-day row: say when it opens (or that it's due) instead of a
  // bare row of dashes that reads like missing data.
  const unlockAt = !last30 && item.resultsUnlockAt ? new Date(item.resultsUnlockAt) : null
  const last30Hint = unlockAt
    ? unlockAt.getTime() > Date.now()
      ? `Opens ${formatShortDate(unlockAt)}`
      : "Awaiting results"
    : null
  const engRate = engagementRate(eop)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-8 py-5 bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs">
              <ImageIcon className="size-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  View Content
                </h2>
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {brandName(item.brand)}
                </span>
                {item.hasAds && (
                  <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                    ADS
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">
                {item.content} — published content details for {formattedDate}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col gap-8 [scrollbar-width:thin]">
          {/* Top 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Impr. / View
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {num(eop?.imprView)}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Engagement
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {num(calculateEngagement(eop))}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4.5 shadow-xs transition-all hover:border-primary/20">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Save
              </span>
              <p className="mt-2 text-2xl font-black text-foreground tracking-tight">
                {num(eop?.save)}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4.5 shadow-xs transition-all hover:border-emerald-500/40">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Engagement Rate
                </span>
                <TrendingUp className="size-4 text-emerald-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-500 tracking-tight">
                {engRate}%
              </p>
            </div>
          </div>

          {/* Section 1: Post Details */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-muted font-bold text-xs text-foreground">
                1
              </span>
              <h3 className="text-sm font-bold tracking-tight text-foreground">
                Post Details
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <StatCard dot={FIELD_DOTS.contentPillar} label="Content Pillar" value={item.contentPillar ?? "—"} />
              <StatCard dot={FIELD_DOTS.platform} label="Platform" value={item.platform} />
              <StatCard dot={FIELD_DOTS.format} label="Format" value={item.format ?? "—"} />
              <StatCard dot={item.status ? STATUS_DOT[item.status] : "#94a3b8"} label="Status" value={item.status ?? "—"} />
            </div>
          </div>

          {/* Section 2: Content Info */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2">
              <span className="flex size-5.5 items-center justify-center rounded-full bg-muted font-bold text-xs text-foreground">
                2
              </span>
              <h3 className="text-sm font-bold tracking-tight text-foreground">
                Content Info
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/70 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <span className="size-2 rounded-full bg-[#8b5cf6]" />
                  <span className="text-xs font-bold text-foreground">Content Name</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">Name</span>
                    <p className="mt-0.5 text-sm font-bold text-foreground">
                      {item.contentName || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">Campaign</span>
                    <p className="mt-0.5 text-sm font-bold text-foreground">{item.campaign || "—"}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-4.5 shadow-2xs flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <span className="size-2 rounded-full bg-[#06b6d4]" />
                  <span className="text-xs font-bold text-foreground">Link to Post</span>
                </div>
                {item.linkToPost ? (
                  <a
                    href={toPostHref(item.linkToPost)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-primary underline underline-offset-2 break-all"
                  >
                    {item.linkToPost}
                  </a>
                ) : (
                  <p className="text-sm font-bold text-muted-foreground">—</p>
                )}
              </div>
            </div>

            {item.remarks && (
              <div className="rounded-2xl border border-border/70 bg-card p-4.5 shadow-2xs">
                <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">Remarks</span>
                <p className="mt-1 text-sm font-medium text-foreground leading-relaxed">
                  {item.remarks}
                </p>
              </div>
            )}
          </div>

          {/* Section 3: Performance Results Table */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-5.5 items-center justify-center rounded-full bg-muted font-bold text-xs text-foreground">
                  3
                </span>
                <h3 className="text-sm font-bold tracking-tight text-foreground">
                  Performance Results
                </h3>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                2 Reporting Periods
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 px-5">Period</th>
                      <th className="py-3 px-5">Impr. / View</th>
                      <th className="py-3 px-5">Engagement</th>
                      <th className="py-3 px-5">Likes</th>
                      <th className="py-3 px-5">Comment</th>
                      <th className="py-3 px-5">Share</th>
                      <th className="py-3 px-5 text-right">Save</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 font-medium text-[13px]">
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-foreground flex items-center gap-2">
                        <Layers className="size-3.5 text-primary" />
                        <span>End of Period</span>
                      </td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(eop?.imprView)}</td>
                      <td className="py-3.5 px-5 font-bold text-foreground">{num(calculateEngagement(eop))}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(eop?.likes)}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(eop?.comment)}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(eop?.share)}</td>
                      <td className="py-3.5 px-5 text-right font-bold text-foreground">{num(eop?.save)}</td>
                    </tr>

                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-foreground flex items-center gap-2">
                        <Layers className="size-3.5 text-primary" />
                        <span>
                          30 Days
                          {last30Hint && (
                            <span className="block text-[11px] font-medium text-muted-foreground">{last30Hint}</span>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(last30?.imprView)}</td>
                      <td className="py-3.5 px-5 font-bold text-foreground">{num(calculateEngagement(last30))}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(last30?.likes)}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(last30?.comment)}</td>
                      <td className="py-3.5 px-5 text-muted-foreground">{num(last30?.share)}</td>
                      <td className="py-3.5 px-5 text-right font-bold text-foreground">{num(last30?.save)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Summary Banner */}
              <div className="flex flex-wrap items-center justify-between border-t border-border/80 bg-muted/40 px-5 py-3.5 text-xs">
                <span className="font-bold text-muted-foreground uppercase tracking-wide text-[11px]">
                  Engagement Summary
                </span>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <span className="text-muted-foreground">
                    Total Impr.: <span className="text-foreground">{num(eop?.imprView)}</span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${
                      item.hasAds
                        ? "text-amber-600 bg-amber-500/10 dark:text-amber-400"
                        : "text-emerald-500 bg-emerald-500/10"
                    }`}
                  >
                    {item.hasAds ? "Boosted Post" : "Organic Post"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-end gap-3 border-t border-border/80 px-8 py-4 bg-card">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 cursor-pointer items-center rounded-xl border border-border/80 bg-card px-5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95"
          >
            Close
          </button>
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(item)
              }}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-xl bg-primary px-6 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-95"
            >
              <Pencil className="size-3.5" />
              <span>Edit Content</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
