import { ExternalLink, X } from "lucide-react"
import type { Creator } from "@/shared/api/creators"
import { Avatar, AvatarFallback } from "@/shared/ui/avatar"
import { picNames, platformLabel, profileUrl, tierLabel } from "../model/creator-display"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useBrandName } from "@/shared/model/brands"

interface KolDetailModalProps {
  isOpen: boolean
  kol: Creator | null
  onClose: () => void
}

// nano/micro/mid/macro/mega, same CreatorTier order as creators.service.ts's
// computeTier — mid was missing here, so a 50k-500k follower creator fell
// through to INACTIVE_BADGE's gray, visually indistinguishable from the
// separate Active/Inactive status badge next to it.
const TIER_BADGE: Record<string, string> = {
  nano: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
  micro: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  mid: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  macro: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  mega: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
}

const ACTIVE_BADGE = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
const INACTIVE_BADGE = "bg-muted text-muted-foreground"

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 px-4 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-lg font-bold text-foreground">{value}</div>
    </div>
  )
}

/** Read-only detail of one creator account from GET /creators — its reach, note, and brand campaigns. */
export function KolDetailModal({ isOpen, kol, onClose }: KolDetailModalProps) {
  const brandName = useBrandName()
  useEscapeKey(isOpen, onClose)
  if (!isOpen || !kol) return null

  const account = kol.accountName || "(no account name)"
  const initials = account.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "?"
  const tierBadge = kol.tier ? (TIER_BADGE[kol.tier.toLowerCase()] ?? INACTIVE_BADGE) : null
  const activeCampaigns = kol.campaigns.filter((c) => c.isActive).length
  const pics = picNames(kol)
  const url = profileUrl(kol)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border/80 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar size="lg" className="shadow-xs">
              <AvatarFallback className="bg-primary/10 font-bold text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold tracking-tight text-foreground">
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open ${platformLabel(kol.platform)} Profile`}
                    className="group/link inline-flex max-w-full items-center gap-1.5 hover:text-primary hover:underline underline-offset-2"
                  >
                    <span className="truncate">{account}</span>
                    <ExternalLink className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover/link:text-primary" />
                  </a>
                ) : (
                  account
                )}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span>{platformLabel(kol.platform)}</span>
                {tierBadge && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] leading-none font-bold ${tierBadge}`}>
                    {tierLabel(kol.tier)}
                  </span>
                )}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] leading-none font-bold ${
                    kol.isActive ? ACTIVE_BADGE : INACTIVE_BADGE
                  }`}
                >
                  {kol.isActive ? "Active" : "Inactive"}
                </span>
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
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Stat label="Followers" value={kol.followerCount != null ? kol.followerCount.toLocaleString() : "—"} />
            <Stat label="Active Campaigns" value={`${activeCampaigns} of ${kol.campaigns.length}`} />
            <Stat label="PIC" value={pics.length ? pics.join(", ") : "—"} />
          </div>

          {kol.note && (
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Note</div>
              <p className="rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 text-xs leading-relaxed text-foreground">
                {kol.note}
              </p>
            </div>
          )}

          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Brand campaigns
            </div>
            {kol.campaigns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                Not on any brand campaign yet
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/70">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/20 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 px-3">Brand</th>
                      <th className="py-2 px-3">PIC</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kol.campaigns.map((c, idx) => (
                      <tr
                        key={`${c.brand}-${idx}`}
                        className={`border-b border-border/40 last:border-b-0 ${idx % 2 === 1 ? "bg-muted/40" : ""}`}
                      >
                        <td className="py-2 px-3 font-semibold text-foreground">{brandName(c.brand)}</td>
                        <td className="py-2 px-3 text-foreground">{c.picName ?? "—"}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] leading-none font-bold ${
                              c.isActive ? ACTIVE_BADGE : INACTIVE_BADGE
                            }`}
                          >
                            {c.isActive ? "Active" : "Ended"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-border/80 bg-muted/10 px-6 py-3.5">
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
