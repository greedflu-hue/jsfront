import { Fragment, useEffect, useRef, useState, type FormEvent } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, RefreshCw, Trash2 } from "lucide-react"
import {
  fetchTrackedCreators,
  trackCreator,
  removeTrackedCreator,
  fetchKalodataSettings,
  updateKalodataSettings,
  fetchSavedAvatar,
  type TrackedCreator,
  type KalodataSettings
} from "@/shared/api/kalodata"
import { useAuth } from "@/shared/lib/auth/auth-context"
import { Button } from "@/shared/ui/button"
import { ConfirmDialog } from "@/shared/ui/confirm-dialog"
import { ErrorState } from "@/shared/ui/error-state"
import { Pagination } from "@/shared/ui/pagination"
import { PeriodField } from "./period-field"
import { AvatarDialog } from "./avatar-dialog"
import { creatorField, creatorMetricKeys } from "./creator-fields"
import { Avatar, AvatarImage, AvatarFallback } from "@/shared/ui/avatar"
import { Skeleton } from "@/shared/ui/skeleton"

const queryKey = ["kalodata-tracked-creators"]
const settingsKey = ["kalodata-settings"]
const numberFormat = new Intl.NumberFormat("th-TH", {
  maximumFractionDigits: 2
})
const dateFormat = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok"
})
function time(value: string | null | undefined) {
  return value ? dateFormat.format(new Date(value)) : "—"
}
function metric(value: unknown): string {
  if (typeof value !== "number" && typeof value !== "string") return "—"
  if (typeof value === "string" && !/^-?\d+(\.\d+)?$/.test(value.trim()))
    return "—"
  const n = Number(value)
  return Number.isFinite(n) ? numberFormat.format(n) : "—"
}
function creatorName(creator: TrackedCreator) {
  return String(
    creator.data.creator_handle ||
      creator.data.creator_nickname ||
      creator.creator_id
  )
}

export function KalodataTestPage() {
  const { role } = useAuth()
  const client = useQueryClient()
  const [creatorId, setCreatorId] = useState("")
  const [idError, setIdError] = useState(false)
  const [message, setMessage] = useState("")
  const [removeTarget, setRemoveTarget] = useState<TrackedCreator | null>(null)
  const [avatarTarget, setAvatarTarget] = useState<TrackedCreator | null>(null)
  const [avatarMessage, setAvatarMessage] = useState("")
  const [removeMessage, setRemoveMessage] = useState("")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const input = useRef<HTMLInputElement>(null)
  const settings = useQuery({
    queryKey: settingsKey,
    queryFn: ({ signal }) => fetchKalodataSettings(signal),
    refetchInterval: 15_000
  })
  const list = useQuery({
    queryKey: [...queryKey, page, limit],
    queryFn: ({ signal }) => fetchTrackedCreators({ page, limit }, signal),
    refetchInterval: 15_000
  })
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey }),
      client.invalidateQueries({ queryKey: settingsKey })
    ])
  }
  const follow = useMutation({
    mutationFn: trackCreator,
    onSuccess: async (creator) => {
      setCreatorId("")
      setMessage(`ติดตาม ${creatorName(creator)} แล้ว`)
      setPage(1)
      await refresh()
    }
  })
  function add(event: FormEvent) {
    event.preventDefault()
    if (follow.isPending || settings.data?.activeRun) return
    if (!/^\d+$/.test(creatorId.trim())) {
      setIdError(true)
      input.current?.focus()
      return
    }
    setMessage("")
    follow.mutate({ creator_id: creatorId.trim() })
  }
  const summary = list.data?.summary
  const total = list.data?.meta.total ?? 0
  const remove = useMutation({
    mutationFn: (creator: TrackedCreator) => removeTrackedCreator(creator.id),
    onSuccess: async (_, creator) => {
      setRemoveTarget(null)
      setRemoveMessage(`นำ ${creatorName(creator)} ออกจากรายชื่อแล้ว`)
      const remaining = Math.max(0, total - 1)
      setPage((current) =>
        Math.min(current, Math.max(1, Math.ceil(remaining / limit)))
      )
      await refresh()
    }
  })
  function confirmRemoval(creator: TrackedCreator) {
    remove.reset()
    setRemoveMessage("")
    setRemoveTarget(creator)
  }

  const lastPage = Math.max(1, list.data?.meta.totalPages ?? 1)
  const run = settings.data?.activeRun ?? settings.data?.publishedRun
  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-6 p-4 md:p-8">
      <header>
        <h1 className="text-[28px] font-bold tracking-tight">
          Kalodata Creator Test
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          ตลาดไทย · THB · อัปเดตข้อมูลทุกวัน 06:00 น. เวลาไทย
        </p>
      </header>
      {settings.isError && (
        <ErrorState
          fallback="ไม่สามารถโหลดหรือบันทึกข้อมูลได้"
          compact
          error={settings.error}
          onRetry={() => void settings.refetch()}
        />
      )}
      {settings.data && (
        <section
          className="space-y-3 rounded-xl border bg-card p-5"
          aria-label="ช่วงและรอบอัปเดต"
        >
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <p className="font-semibold">
                ช่วงที่เลือก {settings.data.date_range}
              </p>
              <p className="text-sm text-muted-foreground">
                ข้อมูลที่เผยแพร่{" "}
                {settings.data.publishedRun?.resolvedRange ?? "รอรอบแรก"}
              </p>
            </div>
            <div className="text-sm">
              <p>รอบล่าสุด {time(settings.data.publishedRun?.finishedAt)}</p>
              <p>รอบถัดไป {time(settings.data.nextSyncAt)}</p>
            </div>
          </div>
          <p className="text-sm">
            ประมาณ {metric(settings.data.estimates.monthlyCredits)} เครดิต / 31
            วัน จากงบ {settings.data.estimates.monthlyBudget} เครดิต สำหรับ{" "}
            {settings.data.creatorCount} คน
          </p>
          <p className="text-xs text-muted-foreground">
            ประมาณจาก 0.1 เครดิตต่อคำขอข้อมูล Creator
            ไม่รวมการเพิ่มคนและเปลี่ยนช่วง รูปที่อัปโหลดเองไม่ใช้เครดิต Kalodata
          </p>
          {run && (
            <div role="status" className="rounded-lg bg-muted/50 p-3 text-sm">
              {settings.data.activeRun ? "กำลังอัปเดต" : "ผลรอบล่าสุด"} · สำเร็จ{" "}
              {run.succeeded}/{run.total} · ล้มเหลว {run.failed}
              {settings.data.activeRun && (
                <progress
                  aria-label="ความคืบหน้าการอัปเดต"
                  className="mt-2 block w-full"
                  value={run.succeeded + run.failed}
                  max={Math.max(1, run.total)}
                />
              )}
              {run.error && (
                <p className="mt-1 text-destructive">
                  {run.error === "KALODATA_INSUFFICIENT_CREDIT"
                    ? "เครดิต Kalodata ไม่เพียงพอ กรุณาตรวจยอดเครดิต"
                    : `รอบนี้มีปัญหา (${run.error})`}
                </p>
              )}
            </div>
          )}
          {role === "admin" && (
            <SharedPeriod settings={settings.data} onSaved={refresh} />
          )}
        </section>
      )}
      {role === "admin" && (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold">ติดตาม Creator</h2>
          <form
            noValidate
            onSubmit={add}
            className="mt-3 flex flex-wrap items-end gap-3"
          >
            <div className="min-w-60 flex-1">
              <label htmlFor="creator-id" className="mb-1 block text-sm">
                TikTok Creator ID
              </label>
              <input
                ref={input}
                id="creator-id"
                inputMode="numeric"
                autoComplete="off"
                value={creatorId}
                onChange={(e) => {
                  setCreatorId(e.target.value)
                  setIdError(false)
                }}
                disabled={follow.isPending || !!settings.data?.activeRun}
                aria-invalid={idError}
                aria-describedby={idError ? "id-error" : undefined}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
            <Button
              type="submit"
              disabled={
                follow.isPending || !settings.data || !!settings.data.activeRun
              }
            >
              <Plus aria-hidden="true" />
              {follow.isPending ? "กำลังติดตาม…" : "ติดตาม"}
            </Button>
          </form>
          {!!settings.data?.activeRun && (
            <p className="mt-2 text-sm text-muted-foreground">
              เพิ่ม Creator ได้เมื่อรอบอัปเดตเสร็จแล้ว
            </p>
          )}
          {idError && (
            <p id="id-error" role="alert" className="text-sm text-destructive">
              กรอก Creator ID เป็นตัวเลขเท่านั้น
            </p>
          )}
          {follow.isError && (
            <ErrorState
              fallback="ไม่สามารถโหลดหรือบันทึกข้อมูลได้"
              compact
              error={follow.error}
            />
          )}
          <p role="status" className="min-h-5 text-sm text-primary">
            {message}
          </p>
        </section>
      )}
      {summary && (
        <section
          aria-label="สรุปผลงาน"
          className="rounded-xl border bg-card p-5"
        >
          <h2 className="font-semibold">
            สรุปข้อมูลรอบปัจจุบัน · {summary.currentCount} คน
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            ข้อมูลเก่าที่ไม่นำมารวม {summary.staleCount} คน ·
            ข้อมูลครบสำหรับคะแนน {summary.rankingCount} คน
          </p>
          <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["รายได้ (THB)", summary.revenue],
              ["จำนวนขาย", summary.sales],
              ["วิววิดีโอและไลฟ์", summary.views]
            ].map(([label, aggregate]) => {
              const a = aggregate as typeof summary.revenue
              return (
                <div key={String(label)}>
                  <dt className="text-sm text-muted-foreground">
                    {String(label)}รวม
                  </dt>
                  <dd className="text-2xl font-bold tabular-nums">
                    {metric(a.total)}
                  </dd>
                  <dd className="text-sm">
                    เฉลี่ย {metric(a.average)} · {a.count} คน
                  </dd>
                </div>
              )
            })}
            <div>
              <dt className="text-sm text-muted-foreground">
                รายได้วิดีโอ/ไลฟ์ต่อ 1,000 วิวรวม
              </dt>
              <dd className="text-2xl font-bold tabular-nums">
                {metric(summary.efficiency.value)}
              </dd>
              <dd className="text-sm">THB · {summary.efficiency.count} คน</dd>
            </div>
          </dl>
          <details className="mt-5 text-sm">
            <summary className="cursor-pointer font-semibold focus-visible:outline-2">
              เกณฑ์คะแนนและเกรด
            </summary>
            <p className="mt-2">
              คะแนน percentile เทียบกับกลุ่มที่ข้อมูลครบ รายได้ 50% + จำนวนขาย
              30% + รายได้วิดีโอและไลฟ์ต่อ 1,000 วิว 20% โดยไม่ใช้ยอดผู้ติดตาม
            </p>
            <p>
              ประสิทธิภาพ = 1,000 × (video_revenue + live_revenue) ÷
              (video_views + live_views)
            </p>
            <p>
              Percentile = 100 × (อันดับเฉลี่ยจากน้อยไปมาก − 1) ÷ (จำนวนคน − 1)
              ค่าศูนย์ได้ 0 และค่าบวกที่เท่ากันทั้งกลุ่มได้ 50
            </p>
            <p>
              S ≥ 90 · A ≥ 75 · B ≥ 60 · C ≥ 40 · D ≥ 20 · F &lt; 20
              ต้องมีข้อมูลครบอย่างน้อย 5 คนจึงให้เกรด
              คะแนนเสมอกันได้อันดับร่วมกัน เกรดอาจเปลี่ยนเมื่อกลุ่มเปลี่ยน
            </p>
          </details>
        </section>
      )}
      <section
        className="overflow-hidden rounded-xl border bg-card"
        aria-label="รายชื่อ Creator"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <h2 className="font-bold">Creator ({total})</h2>
          <Button
            variant="outline"
            onClick={() => void refresh()}
            disabled={list.isFetching}
          >
            <RefreshCw aria-hidden="true" />
            ตรวจข้อมูลที่บันทึก
          </Button>
        </header>
        {list.isError && (
          <ErrorState
            fallback="ไม่สามารถโหลดหรือบันทึกข้อมูลได้"
            compact={!!list.data}
            error={list.error}
            onRetry={() => void list.refetch()}
          />
        )}
        {list.isPending && (
          <div role="status" className="space-y-3 p-5">
            <span className="sr-only">กำลังโหลด</span>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {list.data && total === 0 && (
          <p className="p-8 text-center text-muted-foreground">
            ยังไม่มี Creator ที่ติดตาม
          </p>
        )}
        {!!list.data?.data.length && (
          <div
            className="@container overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="ตารางอันดับ Creator"
          >
            <table className="w-full min-w-[1300px] text-left text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  {[
                    "อันดับ",
                    "Creator",
                    "เกรด / คะแนน",
                    ...creatorMetricKeys.map(
                      (key) => creatorField(key)?.label ?? key
                    ),
                    "ซิงก์สำเร็จล่าสุด",
                    "รายละเอียด"
                  ].map((label) => (
                    <th
                      scope="col"
                      key={label}
                      className="px-4 py-3 font-semibold"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.data.data.map((creator) => (
                  <CreatorRow
                    key={creator.id}
                    creator={creator}
                    onEditAvatar={
                      role === "admin"
                        ? () => {
                            setAvatarMessage("")
                            setAvatarTarget(creator)
                          }
                        : undefined
                    }
                    onRemove={
                      role === "admin" && !remove.isPending
                        ? confirmRemoval
                        : undefined
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {page > lastPage && (
          <Button variant="outline" onClick={() => setPage(lastPage)}>
            กลับไปหน้า {lastPage}
          </Button>
        )}
        {total > 0 && (
          <Pagination
            page={page}
            pageSize={limit}
            totalItems={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setLimit(size)
              setPage(1)
            }}
          />
        )}
      </section>
      {avatarMessage && (
        <p role="status" className="text-sm text-primary">
          {avatarMessage}
        </p>
      )}
      {role === "admin" && avatarTarget && (
        <AvatarDialog
          id={avatarTarget.id}
          name={creatorName(avatarTarget)}
          hasAvatar={!!avatarTarget.avatarUpdatedAt}
          onClose={() => setAvatarTarget(null)}
          onSaved={async (removed) => {
            await client.invalidateQueries({ queryKey })
            setAvatarMessage(
              removed ? "ลบรูปโปรไฟล์แล้ว" : "บันทึกรูปโปรไฟล์แล้ว"
            )
            setAvatarTarget(null)
          }}
        />
      )}
      <p role="status" className="text-sm text-primary">
        {removeMessage}
      </p>
      <ConfirmDialog
        isOpen={role === "admin" && removeTarget !== null}
        tone="danger"
        icon={Trash2}
        title="ลบ Creator ออกจากรายชื่อ?"
        confirmLabel="ลบ Creator"
        isSubmitting={remove.isPending}
        error={
          remove.isError ? "ลบ Creator ไม่สำเร็จ กรุณาลองอีกครั้ง" : undefined
        }
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget && !remove.isPending) remove.mutate(removeTarget)
        }}
      >
        <b>{removeTarget && creatorName(removeTarget)}</b>{" "}
        จะถูกนำออกจากรายชื่อที่ใช้ร่วมกัน ข้อมูลและรูปที่บันทึกไว้ของ Creator
        คนนี้จะถูกลบด้วย
      </ConfirmDialog>
    </div>
  )
}

function SharedPeriod({
  settings,
  onSaved
}: {
  settings: KalodataSettings
  onSaved: () => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [period, setPeriod] = useState(settings.date_range)
  const [revision, setRevision] = useState(settings.revision)
  const save = useMutation({
    mutationFn: () => updateKalodataSettings(period, revision),
    onSuccess: async () => {
      setEditing(false)
      await onSaved()
    },
    onError: async () => {
      await onSaved()
    }
  })
  if (!editing)
    return (
      <Button
        variant="outline"
        disabled={!!settings.activeRun}
        onClick={() => {
          setPeriod(settings.date_range)
          setRevision(settings.revision)
          save.reset()
          setEditing(true)
        }}
      >
        แก้ช่วงของทุก Creator
      </Button>
    )
  return (
    <form
      noValidate
      className="max-w-xl space-y-3 border-t pt-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!save.isPending && !settings.activeRun) save.mutate()
      }}
    >
      <PeriodField
        value={period}
        onChange={setPeriod}
        disabled={save.isPending || !!settings.activeRun}
      />
      <p className="text-sm">
        บันทึกแล้วจะดึงข้อมูลใหม่ {settings.creatorCount} คนทันที ประมาณ{" "}
        {metric(settings.estimates.periodChangeCredits)} เครดิต
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending || !!settings.activeRun}>
          {save.isPending ? "กำลังบันทึก…" : "บันทึกและดึงข้อมูล"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={save.isPending}
          onClick={() => setEditing(false)}
        >
          ยกเลิก
        </Button>
      </div>
      {save.isError && (
        <>
          <ErrorState
            fallback="ไม่สามารถโหลดหรือบันทึกข้อมูลได้"
            compact
            error={save.error}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setRevision(settings.revision)
              save.reset()
            }}
          >
            ใช้การตั้งค่าล่าสุดและลองช่วงที่กรอกอีกครั้ง
          </Button>
        </>
      )}
    </form>
  )
}

function SavedAvatar({ creator }: { creator: TrackedCreator }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!creator.avatarUpdatedAt) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    void fetchSavedAvatar(creator.id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => {
        if (!controller.signal.aborted) setUrl(undefined)
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [creator.id, creator.avatarUpdatedAt])
  return (
    <Avatar size="lg">
      <AvatarImage src={creator.avatarUpdatedAt ? url : undefined} alt="" />
      <AvatarFallback>
        {creatorName(creator).replace("@", "").slice(0, 2).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

function fieldValue(key: string, value: unknown): string {
  if (value === null) return "ไม่มีค่า (null)"
  if (value === "") return 'ข้อความว่าง ("")'
  if (typeof value === "object") return JSON.stringify(value, null, 2)
  if (
    typeof value === "string" &&
    (key === "id" ||
      key.endsWith("_id") ||
      key.endsWith("_ids") ||
      key.includes("contact"))
  )
    return value
  const formatted = metric(value)
  return formatted !== "—" ? formatted : String(value)
}

function CreatorRow({
  creator,
  onEditAvatar,
  onRemove
}: {
  creator: TrackedCreator
  onEditAvatar?: () => void
  onRemove?: (creator: TrackedCreator) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const ranking = creator.ranking
  return (
    <Fragment>
      <tr className="align-top">
        <td className="px-4 py-4 tabular-nums">{ranking?.rank ?? "—"}</td>
        <th scope="row" className="px-4 py-4 font-normal">
          <div className="flex items-center gap-3">
            <SavedAvatar creator={creator} />
            <div>
              <span className="block font-semibold">
                {creatorName(creator)}
              </span>
              <span className="block font-mono text-xs text-muted-foreground">
                {creator.creator_id}
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {creator.region} · {creator.currency} ·{" "}
            {creator.resolvedRange ?? creator.date_range}
          </p>
          {onEditAvatar && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={onEditAvatar}
              aria-label={`${creator.avatarUpdatedAt ? "เปลี่ยนรูป" : "เพิ่มรูป"}ของ ${creatorName(creator)}`}
            >
              {creator.avatarUpdatedAt ? "เปลี่ยนรูป" : "เพิ่มรูป"}
            </Button>
          )}
        </th>
        <td className="px-4 py-4">
          <span className="font-bold">{ranking?.grade ?? "ข้อมูลไม่พอ"}</span>
          <span className="block tabular-nums">
            {ranking ? metric(ranking.score) : "—"}
          </span>
          {ranking && !ranking.grade && (
            <span className="text-xs text-muted-foreground">
              ต้องมีข้อมูลครบ 5 คน
            </span>
          )}
        </td>
        {creatorMetricKeys.map((key) => {
          const value = metric(creator.data[key])
          return (
            <td key={key} className="whitespace-nowrap px-4 py-4 tabular-nums">
              {key === "revenue" && value !== "—"
                ? `${value} ${creator.currency === "THB" ? "บาท" : creator.currency}`
                : value}
            </td>
          )
        })}
        <td className="px-4 py-4">
          <time dateTime={creator.lastSyncedAt}>
            {time(creator.lastSyncedAt)}
          </time>
          <p
            className={
              creator.eligible
                ? "text-xs text-muted-foreground"
                : "text-xs text-destructive"
            }
          >
            {creator.eligible
              ? "ข้อมูลรอบปัจจุบัน"
              : creator.region !== "TH"
                ? "รอดึงข้อมูลตลาดไทย"
                : "ข้อมูลเก่า · ไม่รวมในอันดับ"}
          </p>
        </td>
        <td className="px-4 py-4">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            aria-controls={`creator-details-${creator.id}`}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "ปิด" : "ดูทุกฟิลด์"}
          </Button>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1 text-destructive"
              aria-label={`ลบ ${creatorName(creator)} ออกจากรายชื่อ`}
              onClick={() => onRemove(creator)}
            >
              ลบ
            </Button>
          )}
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={10} className="bg-muted/20 p-5">
            <div
              id={`creator-details-${creator.id}`}
              className="sticky left-5 max-w-[calc(100cqw-2.5rem)]"
            >
              {ranking && (
                <p className="mb-4 text-sm">
                  คะแนนที่ระบบคำนวณ · รายได้{" "}
                  {metric(ranking.components.revenue)} · จำนวนขาย{" "}
                  {metric(ranking.components.sales)} · ประสิทธิภาพ{" "}
                  {metric(ranking.components.efficiency)} · เทียบจาก{" "}
                  {ranking.sampleSize} คน
                </p>
              )}
              <dl className="grid gap-4 @md:grid-cols-2 @4xl:grid-cols-3">
                {Object.entries(creator.data).map(([key, value]) => {
                  const field = creatorField(key)
                  return (
                    <div
                      key={key}
                      className="min-w-0 space-y-1 border-b border-border pb-3"
                    >
                      <dt className="break-words font-semibold">
                        {field && <span className="block">{field.label}</span>}
                        <code className="text-xs font-normal text-muted-foreground">
                          {key}
                        </code>
                      </dt>
                      <dd className="whitespace-pre-wrap break-words">
                        {fieldValue(key, value)}
                      </dd>
                      {field && (
                        <dd className="text-xs leading-relaxed text-muted-foreground">
                          {field.description}
                        </dd>
                      )}
                    </div>
                  )
                })}
              </dl>
              <details className="mt-5">
                <summary className="cursor-pointer font-semibold focus-visible:outline-2">
                  ดู JSON ต้นฉบับ
                </summary>
                <pre className="mt-2 max-h-96 overflow-auto rounded-lg border bg-background p-4 text-xs">
                  {JSON.stringify(creator.data, null, 2)}
                </pre>
              </details>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}
