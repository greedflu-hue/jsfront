import * as React from "react"
import { X } from "lucide-react"
import type { Brand } from "../model/types"
import type { CreateBrandPayload, UpdateBrandPayload } from "@/shared/api/brands"
import { useEscapeKey } from "@/shared/lib/use-escape-key"
import { useUnsavedChangesGuard } from "@/shared/ui/unsaved-changes-guard"

interface BrandFormModalProps {
  isOpen: boolean
  onClose: () => void
  // Undefined = add mode. Present = edit mode, code becomes read-only.
  brand?: Brand
  onSubmit: (payload: CreateBrandPayload | UpdateBrandPayload) => void
  isSubmitting?: boolean
}

function BrandFormModalContent({
  onClose,
  brand,
  onSubmit,
  isSubmitting,
}: Omit<BrandFormModalProps, "isOpen">) {
  const isEdit = brand != null
  const [code, setCode] = React.useState(brand?.code ?? "")
  const [name, setName] = React.useState(brand?.name ?? "")
  // Simple comma-separated input — aliases is just string[] server-side,
  // no need for a dedicated chip-input component for this.
  const [aliasesText, setAliasesText] = React.useState(brand?.aliases.join(", ") ?? "")

  // launchDate/platforms are real Brand/BrandPlatform fields but have no
  // actual consumer yet (no status-from-launchDate logic, and the Daily
  // Sales entry form that platforms was meant to drive is itself still
  // mock-only, no create/update API to wire it to) — left out of this
  // form for now rather than asking for values nothing reads. Both can
  // still be set directly in the DB, and this form extended later, once
  // something real depends on them.

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || (!isEdit && !code.trim())) return

    const aliases = aliasesText
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0)

    if (isEdit) {
      onSubmit({ name: name.trim(), aliases } satisfies UpdateBrandPayload)
    } else {
      onSubmit({ code: code.trim(), name: name.trim(), aliases } satisfies CreateBrandPayload)
    }
  }

  // Backdrop, X, Cancel and Esc all go through this: it asks before
  // throwing away anything typed. A successful save still calls onClose.
  const guard = useUnsavedChangesGuard([code, name, aliasesText], onClose)
  useEscapeKey(true, guard.requestClose)

  return (
    <div
      data-modal
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-0"
      onClick={guard.requestClose}
    >
      <div
        className="relative flex w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {guard.dialog}
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4">
          <h3 className="text-base font-bold text-foreground">{isEdit ? "Edit Brand" : "Add Brand"}</h3>
          <button
            type="button"
            onClick={guard.requestClose}
            className="group/icon flex size-7.5 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4 transition-transform duration-200 group-hover/icon:rotate-90" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4 p-6">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Code</label>
              <input
                type="text"
                required
                autoFocus={!isEdit}
                disabled={isEdit}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. CLM"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs disabled:cursor-not-allowed disabled:bg-muted/40 disabled:text-muted-foreground"
              />
              {isEdit && (
                <p className="mt-1 text-[10.5px] text-muted-foreground">
                  Code can't be changed after creation — it's relied on by the import pipeline.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Brand Name</label>
              <input
                type="text"
                required
                autoFocus={isEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Celimax"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Import Aliases
              </label>
              <input
                type="text"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                placeholder="e.g. CLM, Celimax"
                className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
              />
              <p className="mt-1 text-[10.5px] text-muted-foreground">
                Comma-separated. Matched against uploaded file/sheet names to auto-detect this
                brand during import.
              </p>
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
              disabled={!name.trim() || (!isEdit && !code.trim()) || isSubmitting}
              className="flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs shadow-primary/25 transition-colors hover:bg-primary/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Saving…" : isEdit ? "Save Changes" : "Add Brand"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function BrandFormModal(props: BrandFormModalProps) {
  if (!props.isOpen) return null
  return (
    <BrandFormModalContent
      onClose={props.onClose}
      brand={props.brand}
      onSubmit={props.onSubmit}
      isSubmitting={props.isSubmitting}
    />
  )
}
