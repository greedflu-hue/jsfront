import { useEffect, useId, useRef, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { removeCreatorAvatar, uploadCreatorAvatar } from "@/shared/api/kalodata"
import { Button } from "@/shared/ui/button"

const acceptedTypes = ["image/jpeg", "image/png", "image/webp"]
const maxBytes = 2 * 1024 * 1024

export function AvatarDialog({
  id,
  name,
  hasAvatar,
  onClose,
  onSaved
}: {
  id: string
  name: string
  hasAvatar: boolean
  onClose: () => void
  onSaved: (removed: boolean) => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const fileId = useId()
  const [selection, setSelection] = useState<{ file: File; url: string }>()
  const [validation, setValidation] = useState("")
  const [confirmRemove, setConfirmRemove] = useState(false)
  const save = useMutation({
    mutationFn: (file: File | null) =>
      file ? uploadCreatorAvatar(id, file) : removeCreatorAvatar(id),
    onSuccess: (_, file) => onSaved(file === null)
  })

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  useEffect(() => {
    if (selection) return () => URL.revokeObjectURL(selection.url)
  }, [selection])

  function choose(file: File | undefined) {
    setSelection(undefined)
    setValidation("")
    save.reset()
    if (!file) return
    if (file.size === 0 || file.size > maxBytes) {
      setValidation("เลือกไฟล์รูปขนาดไม่เกิน 2 MB")
      return
    }
    if (file.type && !acceptedTypes.includes(file.type)) {
      setValidation("เลือกไฟล์ JPEG, PNG หรือ WebP")
      return
    }
    setSelection({ file, url: URL.createObjectURL(file) })
  }

  const status = isAxiosError(save.error)
    ? save.error.response?.status
    : undefined
  const error =
    validation ||
    (save.isError
      ? status === 404
        ? "ไม่พบ Creator ในรายชื่อติดตาม"
        : status === 400 || status === 413
          ? "ไฟล์รูปไม่ถูกต้อง เลือก JPEG, PNG หรือ WebP ขนาดไม่เกิน 2 MB"
          : "บันทึกการเปลี่ยนแปลงไม่สำเร็จ กรุณาลองอีกครั้ง"
      : "")

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(26rem,calc(100%-2rem))] overflow-y-auto rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault()
        if (!save.isPending) onClose()
      }}
    >
      <h2 id={titleId} className="break-words text-lg font-bold">
        {hasAvatar ? "เปลี่ยนรูป" : "เพิ่มรูป"}ของ {name}
      </h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (selection && !confirmRemove && !save.isPending)
            save.mutate(selection.file)
        }}
      >
        <div>
          <label className="block text-sm font-medium" htmlFor={fileId}>
            ไฟล์รูปโปรไฟล์
          </label>
          <input
            id={fileId}
            type="file"
            accept={acceptedTypes.join(",")}
            disabled={save.isPending || confirmRemove}
            aria-describedby={`${fileId}-hint`}
            className="mt-2 block w-full rounded-md border border-input p-2 text-sm file:mr-2 file:cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
            onChange={(event) => choose(event.target.files?.[0])}
          />
          <p
            id={`${fileId}-hint`}
            className="mt-1 text-xs text-muted-foreground"
          >
            JPEG, PNG หรือ WebP ขนาดไม่เกิน 2 MB
          </p>
        </div>
        {selection && (
          <img
            src={selection.url}
            alt="ตัวอย่างรูปโปรไฟล์ใหม่"
            className="size-24 rounded-full border border-border object-cover"
          />
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {confirmRemove && (
          <p className="text-sm">
            เมื่อลบรูป ระบบจะแสดงตัวอักษรย่อของ Creator แทน
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={save.isPending}
            onClick={() => {
              if (confirmRemove) {
                setConfirmRemove(false)
                save.reset()
              } else onClose()
            }}
          >
            ยกเลิก
          </Button>
          {hasAvatar && (
            <Button
              type="button"
              variant={confirmRemove ? "destructive" : "ghost"}
              disabled={save.isPending}
              onClick={() => {
                if (confirmRemove) save.mutate(null)
                else {
                  setValidation("")
                  save.reset()
                  setConfirmRemove(true)
                }
              }}
            >
              {confirmRemove
                ? save.isPending
                  ? "กำลังลบ…"
                  : "ยืนยันลบรูป"
                : "ลบรูป"}
            </Button>
          )}
          {!confirmRemove && (
            <Button type="submit" disabled={!selection || save.isPending}>
              {save.isPending ? "กำลังบันทึก…" : "บันทึกรูป"}
            </Button>
          )}
        </div>
      </form>
    </dialog>
  )
}
