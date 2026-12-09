import { Trash2 } from "lucide-react"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface DeletePromotionModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeletePromotionModal({ isOpen, onClose, onConfirm }: DeletePromotionModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      tone="danger"
      icon={Trash2}
      title="Delete Promotion"
      confirmLabel="Delete"
      note={
        <>
          Only for promotions created by mistake. If this campaign actually ran or was cancelled, keep the record and
          just update its status instead.
        </>
      }
      onClose={onClose}
      onConfirm={onConfirm}
    >
      Are you sure you want to delete this promotion? It'll be removed from the list, with no way to undo this from
      here.
    </ConfirmDialog>
  )
}
