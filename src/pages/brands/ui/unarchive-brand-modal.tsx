import { ArchiveRestore } from "lucide-react"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface UnarchiveBrandModalProps {
  isOpen: boolean
  brandName: string
  isSubmitting: boolean
  error: string
  onClose: () => void
  onConfirm: () => void
}

/** Archive Brand's counterpart. Nothing destructive here, so the default (primary) tone. */
export function UnarchiveBrandModal({
  isOpen,
  brandName,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: UnarchiveBrandModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      tone="default"
      icon={ArchiveRestore}
      title="Unarchive Brand"
      confirmLabel="Unarchive"
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      Unarchive <b>{brandName}</b>? It'll show up again in active brand lists and dashboards.
    </ConfirmDialog>
  )
}
