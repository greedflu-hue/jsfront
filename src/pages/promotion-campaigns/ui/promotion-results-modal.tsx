import * as React from "react"
import { X } from "lucide-react"
import { formatCurrency } from "@/shared/lib/format-currency"
import type { PromotionCampaign } from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"
import { useBrandName } from "@/shared/model/brands"

interface PromotionResultsModalProps {
  isOpen: boolean
  campaign: PromotionCampaign | null
  onClose: () => void
  onSave: (campaign: PromotionCampaign) => void
}

function PromotionResultsModalContent({
  campaign,
  onClose,
  onSave,
}: {
  campaign: PromotionCampaign
  onClose: () => void
  onSave: (campaign: PromotionCampaign) => void
}) {
  const brandName = useBrandName()
  const [orders, setOrders] = React.useState<string>(campaign.orders?.toLocaleString() || "")
  const [totalGmv, setTotalGmv] = React.useState<string>(
    campaign.totalGmv ? formatCurrency(campaign.totalGmv) : ""
  )
  const [totalUsed, setTotalUsed] = React.useState<string>(campaign.totalUsed?.toLocaleString() || "")
  const [totalDiscountAmt, setTotalDiscountAmt] = React.useState<string>(
    campaign.totalDiscountAmt ? formatCurrency(campaign.totalDiscountAmt) : ""
  )
  const [remarks, setRemarks] = React.useState<string>(campaign.remarks || "")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const parseNum = (v: string) => Number(v.replace(/,/g, "")) || 0

    onSave({
      ...campaign,
      orders: parseNum(orders),
      totalGmv: parseNum(totalGmv),
      totalUsed: parseNum(totalUsed),
      totalDiscountAmt: parseNum(totalDiscountAmt),
      remarks,
    })
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([orders, totalGmv, totalUsed, totalDiscountAmt, remarks], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[480px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div
          className={`flex justify-between border-b border-border/80 px-6 py-4 ${
            campaign.updatedBy ? "items-start" : "items-center"
          }`}
        >
          <div>
            <h3 className="text-base font-bold text-foreground leading-tight">
              Update Promotion Results — {campaign.campaignName}, {brandName(campaign.brand)}
            </h3>
            {campaign.updatedBy && (
              <p className="mt-1 text-xs text-muted-foreground">
                Last updated by {campaign.updatedBy} · {campaign.updatedAt}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={guard.requestClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground shrink-0 ml-3"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Orders</label>
              <input
                type="text"
                value={orders}
                onChange={(e) => setOrders(e.target.value)}
                placeholder="342"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Total GMV (฿)</label>
              <input
                type="text"
                value={totalGmv}
                onChange={(e) => setTotalGmv(e.target.value)}
                placeholder="89,200"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Total Used</label>
              <input
                type="text"
                value={totalUsed}
                onChange={(e) => setTotalUsed(e.target.value)}
                placeholder="412"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Total Discount Amt (฿)
              </label>
              <input
                type="text"
                value={totalDiscountAmt}
                onChange={(e) => setTotalDiscountAmt(e.target.value)}
                placeholder="14,820"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Remarks</label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. extended 2 days due to high demand, lower redemption than forecast"
              className="w-full rounded-xl border border-border bg-card p-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            />
          </div>
        </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border/80 px-6 py-4">
            <button
              type="button"
              onClick={guard.requestClose}
              className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98]"
            >
              Save Results
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function PromotionResultsModal(props: PromotionResultsModalProps) {
  if (!props.isOpen || !props.campaign) return null
  return (
    <PromotionResultsModalContent
      key={props.campaign.id}
      campaign={props.campaign}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
