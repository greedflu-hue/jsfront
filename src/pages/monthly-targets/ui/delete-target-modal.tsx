import { Trash2 } from "lucide-react"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface DeleteTargetModalProps {
  isOpen: boolean
  /** e.g. "RDL · Nov 2026" */
  label: string
  isSubmitting: boolean
  error: string
  onClose: () => void
  onConfirm: () => void
}

export function DeleteTargetModal({ isOpen, label, isSubmitting, error, onClose, onConfirm }: DeleteTargetModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      tone="danger"
      icon={Trash2}
      title="Delete Target"
      confirmLabel="Delete"
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      Delete the target for <b>{label}</b>? It'll be removed from the list, with no way to undo this from here.
    </ConfirmDialog>
  )
}
