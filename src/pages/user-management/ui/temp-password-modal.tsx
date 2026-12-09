import * as React from "react"
import { Check, Copy, KeyRound } from "lucide-react"
import { useEscapeKey } from "@/shared/lib/use-escape-key"

interface TempPasswordModalProps {
  name: string
  /** null = closed. Shown exactly once — the backend never returns it again. */
  password: string | null
  onClose: () => void
}

export function TempPasswordModal({ name, password, onClose }: TempPasswordModalProps) {
  useEscapeKey(password !== null, onClose)
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => setCopied(false), [password])
  if (password === null) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch {
      // Clipboard can be blocked (e.g. insecure context) — the password is
      // still on screen to copy by hand.
    }
  }

  return (
    // No click-outside close: dismissing by accident would lose a password
    // that can't be shown again.
    <div data-modal className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0">
      <div className="relative flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95">
        <div className="flex flex-col items-center gap-3 px-6 pt-6 pb-4 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <KeyRound className="size-5" />
          </div>
          <h3 className="text-base font-bold text-foreground">Temporary Password for {name}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Send this to them now — it's shown only once and can't be retrieved after you close this.
          </p>
          <div className="flex w-full items-center gap-2 rounded-xl border border-border bg-muted/30 p-2 pl-4">
            <code className="flex-1 select-all text-left font-mono text-sm font-bold text-foreground break-all">
              {password}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
            >
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
        <div className="flex justify-end border-t border-border/80 bg-muted/10 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
