import * as React from "react"
import { X } from "lucide-react"
import type { ContentItem, ContentResults } from "../model/types"
import { calculateEngagement } from "../model/types"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"
import { useBrandName } from "@/shared/model/brands"

interface ContentFillResultModalProps {
  isOpen: boolean
  item: ContentItem | null
  onClose: () => void
  onSave: (item: ContentItem) => void
}

type FieldKey = "imprView" | "comment" | "share" | "save"

const EMPTY_STATE: Record<FieldKey, string> = {
  imprView: "",
  comment: "",
  share: "",
  save: "",
}

function resultsToState(results?: ContentResults): Record<FieldKey, string> {
  if (!results) return EMPTY_STATE
  return {
    imprView: results.imprView?.toString() || "",
    comment: results.comment?.toString() || "",
    share: results.share?.toString() || "",
    save: results.save?.toString() || "",
  }
}

function stateToResults(state: Record<FieldKey, string>): ContentResults {
  const num = (v: string) => Number(v.replace(/,/g, "")) || 0
  return {
    imprView: num(state.imprView),
    comment: num(state.comment),
    share: num(state.share),
    save: num(state.save),
  }
}

function PeriodSection({
  title,
  theme,
  state,
  onChange,
}: {
  title: string
  theme: "green" | "blue"
  state: Record<FieldKey, string>
  onChange: (key: FieldKey, value: string) => void
}) {
  const engagement = calculateEngagement(stateToResults(state))

  const bandClass =
    theme === "green"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
      : "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300"

  return (
    <div className="overflow-hidden rounded-xl border border-border/80">
      <div className={`px-4 py-2 text-xs font-bold ${bandClass}`}>{title}</div>
      <div className="grid grid-cols-2 gap-3 bg-card p-4 sm:grid-cols-5">
        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">
            Impr. / View
          </label>
          <input
            type="text"
            value={state.imprView}
            onChange={(e) => onChange("imprView", e.target.value)}
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1 leading-snug">
            Engagement
          </label>
          <input
            type="text"
            value={engagement.toLocaleString()}
            readOnly
            disabled
            className="w-full h-10 cursor-not-allowed rounded-xl border border-border bg-muted/60 px-3 text-xs font-semibold text-muted-foreground"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">Comment</label>
          <input
            type="text"
            value={state.comment}
            onChange={(e) => onChange("comment", e.target.value)}
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">Share</label>
          <input
            type="text"
            value={state.share}
            onChange={(e) => onChange("share", e.target.value)}
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">Save</label>
          <input
            type="text"
            value={state.save}
            onChange={(e) => onChange("save", e.target.value)}
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
          />
        </div>
      </div>
    </div>
  )
}

function ContentFillResultModalContent({
  item,
  onClose,
  onSave,
}: {
  item: ContentItem
  onClose: () => void
  onSave: (item: ContentItem) => void
}) {
  const brandName = useBrandName()
  const [endOfPeriod, setEndOfPeriod] = React.useState(resultsToState(item.resultsEndOfPeriod))
  const [last30Days, setLast30Days] = React.useState(resultsToState(item.results30Days))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    onSave({
      ...item,
      resultsEndOfPeriod: stateToResults(endOfPeriod),
      results30Days: stateToResults(last30Days),
    })
    onClose()
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([endOfPeriod, last30Days], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[620px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border/80 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-foreground leading-tight">
              Fill Content Results — {item.content}, {brandName(item.brand)}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {item.platform} · {item.format ?? "—"} · {item.dateGroup}
            </p>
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
          <PeriodSection
            title="Results (End of Period)"
            theme="green"
            state={endOfPeriod}
            onChange={(key, value) => setEndOfPeriod((prev) => ({ ...prev, [key]: value }))}
          />

          <PeriodSection
            title="Results (30 Days)"
            theme="blue"
            state={last30Days}
            onChange={(key, value) => setLast30Days((prev) => ({ ...prev, [key]: value }))}
          />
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

export function ContentFillResultModal(props: ContentFillResultModalProps) {
  if (!props.isOpen || !props.item) return null
  return (
    <ContentFillResultModalContent
      key={props.item.id}
      item={props.item}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  )
}
