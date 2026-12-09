import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Bookmark,
  Check,
  ExternalLink,
  Eye,
  Heart,
  MessageCircle,
  Package,
  Share2,
  Sparkles,
  Trophy,
  Truck,
  Users,
  X,
} from "lucide-react"
import type { KolPerformanceEntry } from "@/shared/api/kol-performance"
import { fetchKolProductShipments } from "@/shared/api/kol-product-shipments"
import { useBrandName } from "@/shared/model/brands"
import { formatBahtFull } from "@/shared/lib/format-baht"
import { Avatar, AvatarFallback } from "@/shared/ui/avatar"
import { Skeleton } from "@/shared/ui/skeleton"
import { costOf, entryTypeLabel, monthLabel, platformLabel } from "../model/entry-display"
import { formatShortDate } from "@/shared/lib/iso-date"
import { useEscapeKey } from "@/shared/lib/use-escape-key"

interface AssignmentDetailModalProps {
  isOpen: boolean
  entry: KolPerformanceEntry | null
  costLabel: string
  onClose: () => void
}

const TYPE_BADGE: Record<string, string> = {
  paid: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  barter: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  affiliate_creator: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
}

const SHIP_BY_LABEL: Record<string, string> = { us: "In-house", mycloud: "MyCloud" }

const money = (v: number | null) => (v !== null ? formatBahtFull(v) : "—")

/** Thousands separators without going through Number — impressions/reach arrive as numeric strings that can exceed the safe integer range. */
function formatCount(v: string | number | null): string | null {
  if (v === null || v === "") return null
  const s = String(v)
  return /^\d+$/.test(s) ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : s
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null
  return formatShortDate(iso)
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{children}</div>
  )
}

function HeroStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card px-4 py-3 shadow-xs">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-xl font-bold tracking-tight text-foreground" title={value}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[10px] text-muted-foreground">{hint}</div>}
    </div>
  )
}

function Metric({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-3.5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-bold text-foreground">{value}</div>
      </div>
    </div>
  )
}

function DetailItem({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-xs font-medium break-words text-foreground">{value}</div>
    </div>
  )
}

/**
 * Read-only detail of one performance round from GET /kol-performance —
 * no edit form here, see kol-assignments-page.tsx's own notes on why.
 * For barter, also pulls the linked shipment from GET
 * /kol-product-shipments (matched client-side by creator + brand — the
 * two tables aren't joined server-side, same scope cut as the shipments
 * endpoint's own "List/View only" comment describes).
 *
 * Fields a brand's source Excel doesn't carry come back null and are left
 * out rather than shown as a wall of "—" (e.g. EQQ/Laka report one
 * combined Engagement, the others the Likes/Comments/Shares/Saves split).
 */
export function AssignmentDetailModal({ isOpen, entry, costLabel, onClose }: AssignmentDetailModalProps) {
  const brandName = useBrandName()
  useEscapeKey(isOpen, onClose)
  const isBarter = entry?.entryType === "barter"
  const { data: shipments, isLoading: isShipmentLoading } = useQuery({
    queryKey: ["kol-product-shipments", entry?.brand, entry?.creatorAccountName],
    queryFn: () =>
      fetchKolProductShipments({ brand: entry!.brand, accountName: entry!.creatorAccountName, limit: 1 }),
    enabled: isOpen && isBarter && Boolean(entry),
  })
  const shipment = shipments?.data[0] ?? null

  if (!isOpen || !entry) return null

  const account = entry.creatorAccountName || "(no account name)"
  const initials = account.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "?"
  const cost = costOf(entry)
  const returnRatio = cost && entry.gmv !== null && cost > 0 ? entry.gmv / cost : null
  const postHref = entry.postLink
    ? entry.postLink.startsWith("http")
      ? entry.postLink
      : `https://${entry.postLink}`
    : null

  const reachMetrics = [
    { icon: Eye, label: "Impressions", value: formatCount(entry.impressions) },
    { icon: Users, label: "Reach", value: formatCount(entry.reach) },
    { icon: Sparkles, label: "Engagement", value: formatCount(entry.engagement) },
    { icon: Heart, label: "Likes", value: formatCount(entry.likes) },
    { icon: MessageCircle, label: "Comments", value: formatCount(entry.comments) },
    { icon: Share2, label: "Shares", value: formatCount(entry.shares) },
    { icon: Bookmark, label: "Saves", value: formatCount(entry.saves) },
  ].filter((m): m is { icon: typeof Eye; label: string; value: string } => m.value !== null)

  const dealDetails = [
    { label: "Post Date", value: formatDate(entry.periodPost) },
    { label: "Period Code", value: entry.periodCode },
    {
      label: "Commission",
      value:
        entry.commissionAmount !== null || entry.commissionPct !== null
          ? `${money(entry.commissionAmount)}${entry.commissionPct !== null ? ` (${entry.commissionPct}%)` : ""}`
          : null,
    },
    { label: "Boosted with Ads", value: entry.hasAds ? `Yes${entry.adsCost !== null ? ` · ${money(entry.adsCost)}` : ""}` : "No" },
  ].filter((d): d is { label: string; value: string } => d.value !== null && d.value !== "")

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${account} assignment details`}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-border/80 bg-gradient-to-b from-primary/5 to-transparent px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar size="lg" className="shadow-xs">
                <AvatarFallback className="bg-primary/10 font-bold text-primary">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold tracking-tight text-foreground">{account}</h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                  <span>{platformLabel(entry.creatorPlatform)}</span>
                  <span aria-hidden>·</span>
                  <span>{brandName(entry.brand)}</span>
                  <span aria-hidden>·</span>
                  <span>{monthLabel(entry.periodMonth)}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="group/icon flex size-7.5 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] leading-none font-bold ${
                TYPE_BADGE[entry.entryType] ?? "bg-muted text-muted-foreground"
              }`}
            >
              {entryTypeLabel(entry.entryType)}
            </span>
            {entry.roundStatus && (
              <span className="rounded-full border border-border bg-card px-2.5 py-1 text-[10px] leading-none font-semibold text-foreground">
                {entry.roundStatus}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6 overflow-y-auto p-6">
          {/* Money */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <HeroStat label={costLabel} value={money(cost)} />
            <HeroStat label="GMV" value={money(entry.gmv)} />
            <HeroStat
              label="GMV ÷ Cost"
              value={returnRatio !== null ? `${returnRatio.toFixed(2)}×` : "—"}
              hint={returnRatio === null ? "Needs both cost and GMV" : undefined}
            />
          </div>

          {/* Performance */}
          <div>
            <SectionTitle>Performance</SectionTitle>
            {reachMetrics.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {reachMetrics.map((m) => (
                  <Metric key={m.label} icon={m.icon} label={m.label} value={m.value} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                No performance numbers reported yet
              </div>
            )}
          </div>

          {/* Best-selling SKU */}
          {(entry.bestSellingSku || entry.bestSellingSkuRevenue !== null) && (
            <div>
              <SectionTitle>Best-Selling SKU</SectionTitle>
              <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/20 px-3.5 py-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Trophy className="size-4" />
                </div>
                <div className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground" title={entry.bestSellingSku ?? undefined}>
                  {entry.bestSellingSku ?? "—"}
                </div>
                <div className="shrink-0 text-sm font-bold text-foreground">{money(entry.bestSellingSkuRevenue)}</div>
              </div>
            </div>
          )}

          {/* Round details */}
          {dealDetails.length > 0 && (
            <div>
              <SectionTitle>Round Details</SectionTitle>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 rounded-xl border border-border/70 bg-muted/20 px-4 py-3.5">
                {dealDetails.map((d) => (
                  <DetailItem key={d.label} label={d.label} value={d.value} />
                ))}
              </div>
            </div>
          )}

          {/* Product & Shipment — barter only, from the linked kol_product_shipments row */}
          {isBarter && (
            <div>
              <SectionTitle>Product & Shipment</SectionTitle>
              {isShipmentLoading ? (
                <div className="overflow-hidden rounded-xl border border-border/70">
                  <div className="flex items-center gap-3 border-b border-border/60 bg-muted/20 px-4 py-3">
                    <Skeleton className="size-8 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-3.5 w-40" />
                      <Skeleton className="mt-1.5 h-3 w-24" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 px-4 py-3.5">
                    <Skeleton className="h-7 w-28" />
                    <Skeleton className="h-7 w-20" />
                    <Skeleton className="col-span-2 h-7 w-full" />
                  </div>
                </div>
              ) : !shipment ? (
                <div className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                  No shipment recorded yet
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border/70">
                  <div className="flex items-center gap-3 border-b border-border/60 bg-muted/20 px-4 py-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Package className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-foreground">{shipment.productName ?? "—"}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {shipment.sku && <>SKU {shipment.sku} · </>}Qty {shipment.qty ?? "—"} · {money(shipment.productCost)}
                      </div>
                    </div>
                  </div>

                  {/* Booked → Shipped tracker */}
                  <div className="flex items-center gap-2 px-4 pt-3.5 text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                      Booked
                    </span>
                    <span
                      className={`h-0.5 flex-1 rounded-full ${shipment.shipStatus === "shipped" ? "bg-primary" : "bg-border"}`}
                    />
                    <span
                      className={`flex items-center gap-1.5 ${
                        shipment.shipStatus === "shipped" ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`flex size-4.5 items-center justify-center rounded-full ${
                          shipment.shipStatus === "shipped"
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card"
                        }`}
                      >
                        {shipment.shipStatus === "shipped" ? <Check className="size-3" /> : <Truck className="size-2.5" />}
                      </span>
                      Shipped
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 px-4 py-3.5">
                    <DetailItem label="Tracking No." value={shipment.trackingNo ?? "—"} />
                    <DetailItem label="Ship By" value={shipment.shipBy ? (SHIP_BY_LABEL[shipment.shipBy] ?? shipment.shipBy) : "—"} />
                    <DetailItem label="Shipped On" value={shipment.shippedAt ? formatShortDate(shipment.shippedAt) : "—"} />
                    <DetailItem label="Address" value={shipment.address ?? "—"} wide />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/80 bg-muted/10 px-6 py-3.5">
          {postHref ? (
            <a
              href={postHref}
              target="_blank"
              rel="noopener noreferrer"
              className="group/link flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              View Post
              <ExternalLink className="size-3.5 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">No post link yet</span>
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
