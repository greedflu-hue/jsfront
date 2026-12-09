import { Archive } from "lucide-react"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"

interface ArchiveBrandModalProps {
  isOpen: boolean
  brandName: string
  isSubmitting: boolean
  error: string
  onClose: () => void
  onConfirm: () => void
}

/** Nothing is deleted and it can be unarchived anytime, so warning (amber), not danger (red). */
export function ArchiveBrandModal({ isOpen, brandName, isSubmitting, error, onClose, onConfirm }: ArchiveBrandModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      tone="warning"
      icon={Archive}
      title="Archive Brand"
      confirmLabel="Archive"
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      Archive <b>{brandName}</b>? This hides it from active brand lists and dashboards. Nothing is deleted — switch to
      the Archived tab and unarchive it anytime.
    </ConfirmDialog>
  )
}
