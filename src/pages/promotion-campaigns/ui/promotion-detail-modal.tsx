import type { ReactNode } from "react"
import { X, Tag, ShoppingCart, Wallet, Ticket, Percent, Calendar } from "lucide-react"
import { formatTimeRange } from "@/shared/lib/format-time-range"
import { formatCurrency } from "@/shared/lib/format-currency"
import { computePromotionStatus } from "../model/types"
import type { PromotionCampaign, PromotionStatus } from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useBrandName } from "@/shared/model/brands"

interface PromotionDetailModalProps {
  isOpen: boolean
  campaign: PromotionCampaign | null
  onClose: () => void
}

const STATUS_BADGE: Record<PromotionStatus, string> = {
  Active: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  Ended: "bg-muted text-muted-foreground",
}

function num(v?: number): string {
  return v?.toLocaleString() ?? "—"
}

function StatCard({
  icon,
  label,
  value,
  tint,
}: {
  icon: ReactNode
  label: string
  value: string
  tint: string
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-gradient-to-br from-card to-muted/20 p-4 shadow-xs">
      <div className={`flex size-8 items-center justify-center rounded-lg ${tint}`}>{icon}</div>
      <div className="mt-2.5">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
          {label}
        </p>
        <p className="mt-0.5 text-lg font-black tracking-tight text-foreground">{value}</p>
      </div>
    </div>
  )
}

function Field({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-muted/10 p-2.5">
      <span className="text-[10.5px] font-semibold text-muted-foreground uppercase whitespace-nowrap">
        {label}
      </span>
      <p className="mt-0.5 text-sm font-bold text-foreground">{value}</p>
      {caption && <p className="mt-0.5 text-[11px] text-muted-foreground">{caption}</p>}
    </div>
  )
}

export function PromotionDetailModal({ isOpen, campaign, onClose }: PromotionDetailModalProps) {
  const brandName = useBrandName()
  useEscapeKey(isOpen, onClose)
  if (!isOpen || !campaign) return null

  const status = computePromotionStatus(campaign)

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
        <div className="flex items-center justify-between border-b border-border/80 px-7 py-5 bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-3.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-xs">
              <Tag className="size-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  {campaign.campaignName}
                </h2>
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {brandName(campaign.brand)}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[status]}`}
                >
                  {status}
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Calendar className="size-3" />
                {campaign.dateLabel} · {campaign.platform}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="group/icon flex size-7.5 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-7 flex flex-col gap-6 [scrollbar-width:thin]">
          {/* Results */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<ShoppingCart className="size-4" />}
              label="Orders"
              value={num(campaign.orders)}
              tint="bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400"
            />
            <StatCard
              icon={<Wallet className="size-4" />}
              label="Total GMV"
              value={campaign.totalGmv !== undefined ? `฿${formatCurrency(campaign.totalGmv)}` : "—"}
              tint="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
            />
            <StatCard
              icon={<Ticket className="size-4" />}
              label="Total Used"
              value={num(campaign.totalUsed)}
              tint="bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-400"
            />
            <StatCard
              icon={<Percent className="size-4" />}
              label="Discount"
              value={campaign.totalDiscountAmt !== undefined ? `฿${formatCurrency(campaign.totalDiscountAmt)}` : "—"}
              tint="bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
            />
          </div>

          {/* Promotion Details */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold tracking-tight text-foreground">Promotion Details</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <Field label="Promo Type" value={campaign.promoType || "—"} />
              <Field
                label="Time Slot"
                value={campaign.timeSlot ? formatTimeRange(campaign.timeSlot) : "—"}
              />
              <Field label="Discount Detail" value={campaign.discountRule || "—"} />
              <Field
                label="Min. Spend"
                value={campaign.minSpend ? `฿${formatCurrency(campaign.minSpend)}` : "—"}
              />
              <Field
                label="Max Cap"
                value={campaign.maxCap ? `฿${formatCurrency(campaign.maxCap)}` : "—"}
              />
              <Field
                label="Updated By"
                value={campaign.updatedBy || "—"}
                caption={campaign.updatedBy ? campaign.updatedAt : undefined}
              />
            </div>
          </div>

          {(campaign.remarks || campaign.internalNotes) && (
            <div className="rounded-2xl border border-border/70 bg-card p-4.5 shadow-2xs">
              <span className="text-[10.5px] font-semibold text-muted-foreground uppercase">
                Notes
              </span>
              <p className="mt-1 text-sm font-medium leading-relaxed text-foreground">
                {campaign.remarks || campaign.internalNotes}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-border/80 px-7 py-4 bg-card">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 cursor-pointer items-center rounded-xl border border-border/80 bg-card px-5 text-xs font-bold text-foreground transition-all hover:bg-muted active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
