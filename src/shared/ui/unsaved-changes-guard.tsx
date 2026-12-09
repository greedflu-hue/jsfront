import * as React from "react"
import { AlertTriangle } from "lucide-react"

/**
 * Ask before a form modal closes with edits in it. Pass the form's field
 * values: they're snapshotted on mount (form modals mount only while open),
 * and any difference counts as unsaved. Route every dismiss — backdrop, X,
 * Cancel, Esc — through `requestClose`, render `dialog` inside the modal,
 * and keep calling the real onClose directly after a successful save.
 */
export function useUnsavedChangesGuard(values: unknown[], onClose: () => void) {
  const initial = React.useRef(JSON.stringify(values))
  const isDirty = JSON.stringify(values) !== initial.current
  const [confirming, setConfirming] = React.useState(false)

  const requestClose = () => {
    // A second dismiss while the prompt is up (e.g. Esc) backs out of it.
    if (confirming) setConfirming(false)
    else if (isDirty) setConfirming(true)
    else onClose()
  }

  const dialog = confirming ? (
    <DiscardChangesDialog onKeepEditing={() => setConfirming(false)} onDiscard={onClose} />
  ) : null

  return { requestClose, dialog, isDirty }
}

function DiscardChangesDialog({ onKeepEditing, onDiscard }: { onKeepEditing: () => void; onDiscard: () => void }) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/40 p-6 animate-in fade-in-0 duration-150"
      onClick={(e) => {
        e.stopPropagation()
        onKeepEditing()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discard-changes-title"
        className="w-full max-w-[340px] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 p-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-4.5" />
          </div>
          <div>
            <h3 id="discard-changes-title" className="text-sm font-bold text-foreground">
              Discard Changes?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              You have unsaved changes. If you close now, they'll be lost.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-border/80 bg-muted/10 px-5 py-3">
          <button
            type="button"
            autoFocus
            onClick={onKeepEditing}
            className="flex h-9 cursor-pointer items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            Keep Editing
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="flex h-9 cursor-pointer items-center rounded-lg bg-[#b91c1c] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#991b1b] active:scale-[0.98]"
          >
            Discard
          </button>
        </div>
      </div>
    </div>
  )
}
