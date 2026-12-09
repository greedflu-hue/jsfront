import { KeyRound, UserCheck, UserCog, UserX, type LucideIcon } from "lucide-react"
import { nameOf, ROLE_LABEL, type StaffRole, type UserAccount } from "@/shared/api/users"
import { ConfirmDialog, type ConfirmTone } from "@/shared/ui/confirm-dialog"

export type PendingAction =
  | { kind: "approve" | "reject" | "activate" | "disable" | "reset-password"; user: UserAccount }
  | { kind: "role"; user: UserAccount; role: StaffRole }

function describe(action: PendingAction): {
  title: string
  body: string
  confirm: string
  tone: ConfirmTone
  icon: LucideIcon
} {
  const name = nameOf(action.user)
  switch (action.kind) {
    case "approve":
      return {
        title: "Approve Account",
        body: `${name} (${action.user.email}) will be able to sign in.`,
        confirm: "Approve",
        tone: "success",
        icon: UserCheck,
      }
    case "reject":
      return {
        title: "Reject Sign-Up",
        body: `${name} won't be able to sign in. The account is kept as inactive, so it can still be activated later.`,
        confirm: "Reject",
        tone: "danger",
        icon: UserX,
      }
    case "activate":
      return {
        title: "Activate Account",
        body: `${name} will be able to sign in again.`,
        confirm: "Activate",
        tone: "default",
        icon: UserCheck,
      }
    case "disable":
      return {
        title: "Disable Account",
        body: `${name} will be signed out and can't sign in until the account is activated again.`,
        confirm: "Disable",
        tone: "danger",
        icon: UserX,
      }
    case "role":
      return {
        title: "Change Role",
        body: `Change ${name}'s role to ${ROLE_LABEL[action.role]}?`,
        confirm: "Change Role",
        tone: "default",
        icon: UserCog,
      }
    case "reset-password":
      return {
        title: "Reset Password",
        body: `${name}'s current password stops working right away. You'll get a temporary password to send them, shown only once.`,
        confirm: "Reset Password",
        // Reversible (they get a temp password), so warning rather than red.
        tone: "warning",
        icon: KeyRound,
      }
  }
}

interface ConfirmActionModalProps {
  action: PendingAction | null
  isSubmitting: boolean
  error: string
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmActionModal({ action, isSubmitting, error, onClose, onConfirm }: ConfirmActionModalProps) {
  if (!action) return null
  const { title, body, confirm, tone, icon } = describe(action)

  return (
    <ConfirmDialog
      isOpen
      tone={tone}
      icon={icon}
      title={title}
      confirmLabel={confirm}
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {body}
    </ConfirmDialog>
  )
}
