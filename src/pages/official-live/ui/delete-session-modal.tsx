import { Trash2 } from "lucide-react"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface DeleteSessionModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export function DeleteSessionModal({ isOpen, onClose, onConfirm }: DeleteSessionModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      tone="danger"
      icon={Trash2}
      title="Delete Live Session"
      confirmLabel="Delete"
      note={
        <>
          Only for sessions created by mistake. If this live actually happened or was called off, use "Cancel this
          session" instead so there's a record of it.
        </>
      }
      onClose={onClose}
      onConfirm={onConfirm}
    >
      Are you sure you want to delete this session? This removes it completely and can't be undone.
    </ConfirmDialog>
  )
}
