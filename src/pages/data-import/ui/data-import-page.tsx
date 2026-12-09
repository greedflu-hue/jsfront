import * as React from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileSpreadsheet,
  HelpCircle,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { toast } from "@/shared/ui/toaster"
import { SuccessCheck } from "@/shared/ui/success-check"
import { HungryMascot, type MascotMood } from "./hungry-mascot"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import {
  previewExcelFiles,
  commitExcelFiles,
  type FileImportResult,
  type FileSheetOverrides,
  type FileBrandOverride,
  type TableResult,
  type TableKey,
  type SheetMapKey,
} from "@/shared/api/data-import"
import { fetchBrands } from "@/shared/api/brands"
import { useBrandName } from "@/shared/model/brands"

const TABLE_LABELS: Record<TableKey, string> = {
  creators: "Creators",
  dailySalesEntries: "Daily Sales",
  officialLiveSessions: "Official Live",
  affiliateLiveSessions: "Affiliate Live",
  contentPosts: "Content Posts",
  kolPerformanceEntries: "KOL Performance",
}

// Labels + a "not used" option for the sheet-mapping picker — a brand
// with no data for a given table picks this instead of a real sheet, so
// the same table doesn't keep getting asked about on every future upload.
const SHEET_MAP_KEY_LABELS: Record<SheetMapKey, string> = {
  daily_sales: "Daily Sales",
  content_posts: "Content Posts",
  creators: "Creators (KOL roster)",
  kol_performance: "KOL Performance",
  live_official: "Official Live",
  live_affiliate_paid: "Affiliate Live — Paid",
  live_affiliate_unpaid: "Affiliate Live — Unpaid",
}
const NOT_USED = "not_used"
const NOT_USED_LABEL = "Not used for this brand"

// Compact trigger for the inline pickers inside a file's result card.
const SMALL_TRIGGER =
  "h-7 gap-1.5 rounded-md border-border bg-background px-2 text-[11px] text-foreground shadow-none"

// Light keyword guess to prefill the picker so staff usually just confirm
// instead of hunting through every sheet name — never applied without
// being shown in the dropdown first, and easy to change before the
// "Update preview" click that actually confirms it.
const SHEET_MAP_KEY_KEYWORDS: Record<SheetMapKey, string[]> = {
  daily_sales: ["sales", "daily"],
  content_posts: ["content"],
  creators: ["kol"],
  kol_performance: ["kol"],
  live_official: ["official"],
  live_affiliate_paid: ["paid"],
  live_affiliate_unpaid: ["unpaid"],
}

function guessSheetForKey(key: SheetMapKey, sheetNames: string[]): string | undefined {
  const keywords = SHEET_MAP_KEY_KEYWORDS[key]
  return sheetNames.find((name) => {
    const lower = name.toLowerCase()
    return keywords.some((kw) => lower.includes(kw))
  })
}

// creators and kol_performance always come from the exact same "KOL"
// sheet (clean_kol_performance.py's own comment: identity vs per-month
// performance, read off one sheet two different ways) — picking a sheet
// for one and then being asked to pick it again for the other just reads
// as a glitch, so the picker shows them as one row and applies the choice
// to both.
const MERGED_SHEET_MAP_KEYS: SheetMapKey[][] = [["creators", "kol_performance"]]

function groupUnresolvedKeys(keys: SheetMapKey[]): SheetMapKey[][] {
  const used = new Set<SheetMapKey>()
  const groups: SheetMapKey[][] = []
  for (const merge of MERGED_SHEET_MAP_KEYS) {
    if (merge.every((k) => keys.includes(k))) {
      groups.push(merge)
      merge.forEach((k) => used.add(k))
    }
  }
  for (const key of keys) {
    if (!used.has(key)) groups.push([key])
  }
  return groups
}

const SCRIPT_LABELS: Record<string, string> = {
  "clean_creators.py": "Creators",
  "clean_daily_sales.py": "Daily Sales",
  "clean_live_sessions.py": "Live Sessions",
  "clean_content_posts.py": "Content Posts",
  "clean_kol_performance.py": "KOL Performance",
}

const CATEGORY_LABELS: Record<string, string> = {
  near_duplicates: "Near-duplicate names",
  unmapped_ad_channel: "Unmapped ad channel",
  unmapped_platform: "Unmapped platform",
  avg_duration_unparsed: "Unparsed duration",
  unmapped_format: "Unmapped content format",
  unknown_round_status: "Unrecognized KOL status",
}

function humanizeKey(key: string): string {
  return key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())
}

function summaryLine(summary: TableResult): string {
  const parts = [`${summary.inserted} new`, `${summary.updated} updated`]
  if (summary.unchanged > 0) parts.push(`${summary.unchanged} unchanged`)
  if (summary.skipped > 0) parts.push(`${summary.skipped} skipped`)
  if (summary.deleted) parts.push(`${summary.deleted} removed`)
  return parts.join(", ")
}

// Warnings come back keyed by script name, and each script's value is
// EITHER a flat array of flagged rows (clean_creators.py's near-duplicate
// check) OR an object of category -> array of flagged rows (every other
// script) — normalized here into one flat list the UI can render the same
// way regardless of which shape a given script used.
interface WarningGroup {
  key: string
  scriptLabel: string
  categoryLabel: string
  items: Record<string, unknown>[]
}

function normalizeWarnings(warnings: Record<string, unknown>): WarningGroup[] {
  const groups: WarningGroup[] = []
  for (const [script, value] of Object.entries(warnings)) {
    const scriptLabel = SCRIPT_LABELS[script] ?? script
    if (Array.isArray(value)) {
      if (value.length > 0) {
        groups.push({
          key: script,
          scriptLabel,
          categoryLabel: CATEGORY_LABELS.near_duplicates,
          items: value as Record<string, unknown>[],
        })
      }
      continue
    }
    if (value && typeof value === "object") {
      for (const [category, items] of Object.entries(value as Record<string, unknown>)) {
        if (Array.isArray(items) && items.length > 0) {
          groups.push({
            key: `${script}:${category}`,
            scriptLabel,
            categoryLabel: CATEGORY_LABELS[category] ?? humanizeKey(category),
            items: items as Record<string, unknown>[],
          })
        }
      }
    }
  }
  return groups
}

// A flagged row's raw fields, minus the ones already obvious from context
// (brand matches the file, source_file is the file we just uploaded).
const WARNING_ITEM_HIDDEN_KEYS = new Set(["brand", "source_file"])

function WarningItem({ item }: { item: Record<string, unknown> }) {
  const row = item.source_row
  const rest = Object.entries(item).filter(([k]) => k !== "source_row" && !WARNING_ITEM_HIDDEN_KEYS.has(k))
  return (
    <li className="text-[11px] text-muted-foreground">
      {row != null && <span className="font-semibold text-foreground">Row {String(row)}: </span>}
      {rest.map(([k, v], i) => (
        <span key={k}>
          {i > 0 && ", "}
          {humanizeKey(k)}=<span className="text-foreground">{String(v)}</span>
        </span>
      ))}
    </li>
  )
}

function SampleTable({ rows }: { rows: Record<string, unknown>[] }) {
  const columns = Object.keys(rows[0] ?? {})
  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full min-w-max text-left text-[10.5px]">
        <thead>
          <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground uppercase tracking-wide">
            {columns.map((col) => (
              <th key={col} className="whitespace-nowrap px-2.5 py-1.5 font-semibold">
                {humanizeKey(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/30 last:border-0">
              {columns.map((col) => (
                <td key={col} className="whitespace-nowrap px-2.5 py-1.5 text-foreground">
                  {row[col] === "" || row[col] == null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    String(row[col])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// The riskiest bit of the whole flow: staff explicitly opting a table into
// "remove whatever's missing." Only rendered when there's actually
// something that could be removed — an empty deletionCandidates list means
// nothing's at risk, so there's nothing to ask about.
function DeletionCandidatesBlock({
  table,
  result,
  confirmed,
  onToggle,
}: {
  table: TableKey
  result: TableResult
  confirmed: boolean
  onToggle: (checked: boolean) => void
}) {
  const candidates = result.deletionCandidates
  if (!candidates || candidates.length === 0 || !result.scope) return null
  const plural = candidates.length > 1
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      <div className="flex items-start gap-2">
        <Trash2 className="mt-0.5 size-3.5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold text-destructive">
            {TABLE_LABELS[table] ?? table}: {candidates.length} row{plural ? "s" : ""} from{" "}
            {result.scope.from} – {result.scope.to} {plural ? "are" : "is"} in the database but missing
            from this file
          </div>
          <div className="mt-2">
            <SampleTable rows={candidates.map((c) => c.summary)} />
          </div>
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-[11px] text-foreground">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => onToggle(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              This file is the complete data for{" "}
              <strong>
                {result.scope.from} – {result.scope.to}
              </strong>{" "}
              — remove the row{plural ? "s" : ""} above when I commit
            </span>
          </label>
        </div>
      </div>
    </div>
  )
}

// Shown when detectBrand() found no alias in the filename or any sheet
// name (see FileImportResult.brandNotDetected) — the one case where
// there's genuinely no signal to guess from, so a human has to pick.
function BrandPickerBlock({
  filename,
  value,
  onChange,
}: {
  filename: string
  value: string | undefined
  onChange: (brand: string) => void
}) {
  const { data: brandOptions, isLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: () => fetchBrands(),
  })
  return (
    <div className="mt-2 flex items-center gap-2">
      <label htmlFor={`brand-picker-${filename}`} className="text-[11px] font-medium text-foreground">
        Brand:
      </label>
      <Select value={value ?? ""} onValueChange={(val) => val && onChange(val)} disabled={isLoading}>
        <SelectTrigger id={`brand-picker-${filename}`} className={SMALL_TRIGGER}>
          <SelectValue>
            {(val: string) => {
              const b = brandOptions?.find((o) => o.code === val)
              if (b) return <span className="translate-y-px">{b.name}</span>
              return (
                <span className="translate-y-px text-muted-foreground">
                  {isLoading ? "Loading brands…" : "Select Brand"}
                </span>
              )
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" className="w-max min-w-(--anchor-width)">
          {brandOptions?.map((b) => (
            <SelectItem key={b.code} value={b.code} className="text-[11px]">
              {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

// One labelled sheet dropdown — shared by the "needs a pick" block and the
// "sheets in use" block below.
function SheetPickerRow({
  id,
  label,
  value,
  sheetNames,
  changed = false,
  onPick,
}: {
  id: string
  label: string
  value: string
  sheetNames: string[]
  changed?: boolean
  onPick: (value: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="w-40 shrink-0 text-[11px] text-foreground">
        {label}:
      </label>
      <Select
        value={value}
        onValueChange={(val) => {
          if (val) onPick(val)
        }}
      >
        <SelectTrigger id={id} className={cn(SMALL_TRIGGER, "min-w-0 flex-1")}>
          <SelectValue>
            {(val: string) =>
              val === NOT_USED ? (
                <span className="translate-y-px">{NOT_USED_LABEL}</span>
              ) : val ? (
                <span className="translate-y-px truncate">{val}</span>
              ) : (
                <span className="translate-y-px text-muted-foreground">Select a Sheet…</span>
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" className="w-max min-w-(--anchor-width)">
          {sheetNames.map((name) => (
            <SelectItem key={name} value={name} className="text-[11px]">
              {name}
            </SelectItem>
          ))}
          <SelectItem value={NOT_USED} className="text-[11px] text-muted-foreground">
            {NOT_USED_LABEL}
          </SelectItem>
        </SelectContent>
      </Select>
      {changed && <span className="shrink-0 text-[10px] font-semibold text-amber-600">changed</span>}
    </div>
  )
}

function sheetGroupLabel(group: SheetMapKey[]): string {
  return group.map((k) => SHEET_MAP_KEY_LABELS[k]).join(" + ")
}

// One row per sheet-map key this brand doesn't have a resolved sheet for
// yet (see FileImportResult.unresolvedSheetMapKeys) — a dropdown of this
// file's actual sheet names, plus "not used" for a brand that genuinely
// has no data for that table. The selected value is only ever sent once
// staff clicks "Update preview" — nothing here submits on its own.
function SheetMappingBlock({
  filename,
  unresolvedKeys,
  sheetNames,
  values,
  onChange,
}: {
  filename: string
  unresolvedKeys: SheetMapKey[]
  sheetNames: string[]
  values: Partial<Record<SheetMapKey, string>>
  onChange: (key: SheetMapKey, value: string) => void
}) {
  if (unresolvedKeys.length === 0) return null
  const groups = groupUnresolvedKeys(unresolvedKeys)
  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
      <div className="flex items-start gap-2">
        <HelpCircle className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold text-amber-700">
            This brand doesn't have a known sheet for {groups.length} table
            {groups.length > 1 ? "s" : ""} yet — pick which sheet is which
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {groups.map((group) => {
              const primaryKey = group[0]
              return (
                <SheetPickerRow
                  key={primaryKey}
                  id={`sheet-picker-${filename}-${primaryKey}`}
                  label={sheetGroupLabel(group)}
                  value={values[primaryKey] ?? ""}
                  sheetNames={sheetNames}
                  onPick={(val) => group.forEach((k) => onChange(k, val))}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// The sheet each table is read from on this preview — always shown, so a
// sheet picked wrongly once is visible (and fixable) instead of being reused
// silently on every later upload. Pre-filled with what the backend used;
// a change is only sent on "Update preview" and only saved on commit.
function SheetsInUseBlock({
  filename,
  sheetMap,
  unresolvedKeys,
  sheetNames,
  values,
  onChange,
}: {
  filename: string
  sheetMap: Partial<Record<SheetMapKey, string>>
  unresolvedKeys: SheetMapKey[]
  sheetNames: string[]
  values: Partial<Record<SheetMapKey, string>>
  onChange: (key: SheetMapKey, value: string) => void
}) {
  const keys = (Object.keys(SHEET_MAP_KEY_LABELS) as SheetMapKey[]).filter(
    (k) => sheetMap[k] !== undefined && !unresolvedKeys.includes(k),
  )
  if (keys.length === 0) return null
  const groups = groupUnresolvedKeys(keys)
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="text-[11px] font-semibold text-foreground">Sheets read from this file</div>
      <div className="mt-2 flex flex-col gap-1.5">
        {groups.map((group) => {
          const primaryKey = group[0]
          const used = sheetMap[primaryKey] ?? ""
          const picked = values[primaryKey]
          return (
            <SheetPickerRow
              key={primaryKey}
              id={`sheet-in-use-${filename}-${primaryKey}`}
              label={sheetGroupLabel(group)}
              value={picked ?? used}
              sheetNames={sheetNames}
              changed={picked != null && picked !== used}
              onPick={(val) => group.forEach((k) => onChange(k, val))}
            />
          )
        })}
      </div>
      <p className="mt-2 text-[10.5px] text-muted-foreground">
        Changing a sheet doesn't remove rows already imported from the old one — tick "file is
        complete" for that table below to hide them. A change is saved for this brand only when you
        commit.
      </p>
    </div>
  )
}

// Renders one file's result, shared by the preview step (mode="preview" —
// nothing saved yet, deletion candidates get an interactive confirm
// checkbox) and the final committed step (mode="committed" — read-only,
// shows what actually happened including any `deleted` count).
function FileResultCard({
  result,
  mode,
  confirmedFull,
  onToggleConfirm,
  sheetOverrideValues,
  onSheetOverrideChange,
  brandOverrideValue,
  onBrandOverrideChange,
}: {
  result: FileImportResult
  mode: "preview" | "committed"
  confirmedFull?: Partial<Record<TableKey, boolean>>
  onToggleConfirm?: (table: TableKey, checked: boolean) => void
  sheetOverrideValues?: Partial<Record<SheetMapKey, string>>
  onSheetOverrideChange?: (key: SheetMapKey, value: string) => void
  brandOverrideValue?: string
  onBrandOverrideChange?: (brand: string) => void
}) {
  const brandName = useBrandName()
  if (result.error) {
    // A genuinely undetectable brand gets an interactive picker instead
    // of a dead-end error — every other error (script crash, bad shape)
    // still just reports and stops.
    if (result.brandNotDetected && mode === "preview") {
      return (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-foreground">{result.filename}</div>
            <div className="mt-0.5 text-xs text-destructive">
              Couldn't tell which brand this file belongs to from its filename or sheet names.
            </div>
            <BrandPickerBlock
              filename={result.filename}
              value={brandOverrideValue}
              onChange={(brand) => onBrandOverrideChange?.(brand)}
            />
          </div>
        </div>
      )
    }
    return (
      <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
        <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-foreground">{result.filename}</div>
          <div className="mt-0.5 text-xs text-destructive">{result.error}</div>
        </div>
      </div>
    )
  }

  const tableEntries = Object.entries(result.results).filter(
    (entry): entry is [TableKey, TableResult] => entry[1] != null,
  )
  const sampleEntries = Object.entries(result.samples).filter(
    (entry): entry is [TableKey, Record<string, unknown>[]] => (entry[1]?.length ?? 0) > 0,
  )
  const warningGroups = normalizeWarnings(result.warnings)
  const skipReasonEntries = tableEntries
    .filter(([, summary]) => summary.skippedReasons.length > 0)
    .map(([table, summary]) => ({
      table,
      reasons: summary.skippedReasons,
      samples: summary.skippedSamples,
    }))
  const deletionEntries =
    mode === "preview" ? tableEntries.filter(([, r]) => (r.deletionCandidates?.length ?? 0) > 0) : []

  return (
    <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
      <div className="flex items-start gap-3">
        {mode === "preview" ? (
          <Eye className="mt-0.5 size-4 shrink-0 text-primary" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-xs font-semibold text-foreground">
              {result.filename}
            </span>
            {result.brand && (
              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-bold text-primary">
                {brandName(result.brand)}
              </span>
            )}
          </div>

          {tableEntries.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1">
              {tableEntries.map(([table, summary]) => (
                <li key={table} className="text-[11.5px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {TABLE_LABELS[table] ?? table}:
                  </span>{" "}
                  {summaryLine(summary)}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 text-[11.5px] text-muted-foreground">No Rows Found in This File</div>
          )}

          {/* Table(s) this brand has no known sheet for yet — needs a
              pick before that table can import at all this run. */}
          {mode === "preview" && result.unresolvedSheetMapKeys.length > 0 && (
            <div className="mt-3">
              <SheetMappingBlock
                filename={result.filename}
                unresolvedKeys={result.unresolvedSheetMapKeys}
                sheetNames={result.sheetNames}
                values={sheetOverrideValues ?? {}}
                onChange={(key, value) => onSheetOverrideChange?.(key, value)}
              />
            </div>
          )}

          {mode === "preview" && result.sheetMap && Object.keys(result.sheetMap).length > 0 && (
            <div className="mt-3">
              <SheetsInUseBlock
                filename={result.filename}
                sheetMap={result.sheetMap}
                unresolvedKeys={result.unresolvedSheetMapKeys}
                sheetNames={result.sheetNames}
                values={sheetOverrideValues ?? {}}
                onChange={(key, value) => onSheetOverrideChange?.(key, value)}
              />
            </div>
          )}

          {/* Rows in the DB that look missing from this upload — the one
              thing that needs an explicit decision before it can happen. */}
          {deletionEntries.length > 0 && (
            <div className="mt-3 flex flex-col gap-2.5">
              {deletionEntries.map(([table, r]) => (
                <DeletionCandidatesBlock
                  key={table}
                  table={table}
                  result={r}
                  confirmed={confirmedFull?.[table] ?? false}
                  onToggle={(checked) => onToggleConfirm?.(table, checked)}
                />
              ))}
            </div>
          )}

          {/* Sample data — a few actual parsed rows per table, for eyeballing */}
          {sampleEntries.length > 0 && (
            <details className="mt-3 group/details">
              <summary className="flex cursor-pointer list-none items-center gap-1 text-[11px] font-semibold text-primary select-none">
                <ChevronDown className="size-3 transition-transform group-open/details:rotate-180" />
                Sample data
              </summary>
              <div className="mt-2 flex flex-col gap-3">
                {sampleEntries.map(([table, rows]) => (
                  <div key={table}>
                    <div className="mb-1 text-[10.5px] font-bold text-muted-foreground uppercase tracking-wide">
                      {TABLE_LABELS[table] ?? table}
                    </div>
                    <SampleTable rows={rows} />
                  </div>
                ))}
              </div>
            </details>
          )}

          {/* Rows skipped with a reason (missing required field, etc.) */}
          {skipReasonEntries.length > 0 && (
            <details className="mt-3 group/details">
              <summary className="flex cursor-pointer list-none items-center gap-1 text-[11px] font-semibold text-amber-600 select-none">
                <ChevronDown className="size-3 transition-transform group-open/details:rotate-180" />
                Skipped rows
              </summary>
              <div className="mt-2 flex flex-col gap-3">
                {skipReasonEntries.map(({ table, reasons, samples }) => (
                  <div key={table}>
                    <div className="mb-1 text-[10.5px] font-bold text-muted-foreground uppercase tracking-wide">
                      {TABLE_LABELS[table] ?? table}
                    </div>
                    <ul className="flex flex-col gap-0.5">
                      {reasons.map((reason, i) => (
                        <li key={i} className="text-[11px] text-muted-foreground">
                          {reason}
                        </li>
                      ))}
                    </ul>
                    {samples.length > 0 && (
                      <div className="mt-1.5">
                        <SampleTable rows={samples} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </details>
          )}

          {/* Rows that didn't match a known value (unmapped platform, unknown
              round_status, etc.) — flagged but still imported as-is. */}
          {warningGroups.length > 0 && (
            <details className="mt-3 group/details" open>
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-semibold text-amber-600 select-none">
                <AlertTriangle className="size-3.5 shrink-0" />
                Needs review ({warningGroups.reduce((n, g) => n + g.items.length, 0)} rows)
                <ChevronDown className="size-3 transition-transform group-open/details:rotate-180" />
              </summary>
              <div className="mt-2 flex flex-col gap-2.5">
                {warningGroups.map((group) => (
                  <div key={group.key}>
                    <div className="mb-1 text-[10.5px] font-bold text-muted-foreground uppercase tracking-wide">
                      {group.scriptLabel} — {group.categoryLabel} ({group.items.length})
                    </div>
                    <ul className="flex flex-col gap-0.5">
                      {group.items.map((item, i) => (
                        <WarningItem key={i} item={item} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}

const IMPORT_STEPS = [
  { icon: Upload, title: "Upload", body: "Add each brand's daily .xlsx or .csv — the brand is read from the file." },
  { icon: Eye, title: "Preview", body: "See which days and rows would be added or changed. Nothing is saved yet." },
  { icon: CheckCircle2, title: "Commit", body: "Save the reviewed rows — the pages that use them update right away." },
] as const

// One line for the whole run; the per-file cards below still carry the
// detail (row counts, which file failed and why).
function toastCommitSummary(results: FileImportResult[]) {
  const total = results.length
  const ok = results.filter((r) => !r.error).length
  const files = (n: number) => `${n} file${n === 1 ? "" : "s"}`
  if (ok === total) toast.success(`Imported ${files(total)}`)
  else if (ok === 0) toast.error(total === 1 ? "Import failed — see the file below" : `None of the ${total} files were imported`)
  else toast.error(`Imported ${ok} of ${files(total)} — check the failed ones below`)
}

export function DataImportPage() {
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([])
  const [isDragging, setIsDragging] = React.useState(false)
  // The mascot's brief reaction to the files it was just fed (see HungryMascot).
  const [snack, setSnack] = React.useState<"chewing" | "gagging" | null>(null)
  const snackTimer = React.useRef<number | undefined>(undefined)
  // Remounting the input after every pick (via this key) is the robust
  // fix for browsers that don't reliably re-fire onChange for a file
  // input whose value was only reset to "" — a fresh DOM node sidesteps
  // that entirely, whether the reselect comes from the file dialog or a
  // drag-and-drop that never touches the input at all.
  const [fileInputKey, setFileInputKey] = React.useState(0)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const importResultsRef = React.useRef<HTMLDivElement>(null)

  // Two-phase state: a preview never touches the DB, so `selectedFiles`
  // stays around after it (commit re-submits the same files — no
  // server-side session ties a commit back to the preview that produced
  // it). `confirmedFull` is keyed by filename, then table — always starts
  // empty on a fresh preview, never pre-checked or inferred.
  const [previewResults, setPreviewResults] = React.useState<FileImportResult[] | null>(null)
  const [confirmedFull, setConfirmedFull] = React.useState<
    Record<string, Partial<Record<TableKey, boolean>>>
  >({})
  const [commitResults, setCommitResults] = React.useState<FileImportResult[] | null>(null)
  // Sheet/brand pickers' pending choices, keyed by filename — layered on
  // top of whatever the backend already knows for that brand. Cleared
  // whenever the file selection changes (same staleness rule as
  // previewResults itself). A confirmed choice only persists server-side
  // once actually committed — see commitExcelFiles' own doc comment.
  const [sheetOverrides, setSheetOverrides] = React.useState<
    Record<string, Partial<Record<SheetMapKey, string>>>
  >({})
  const [brandOverrides, setBrandOverrides] = React.useState<Record<string, string>>({})

  const buildSheetOverridesPayload = (): FileSheetOverrides[] =>
    Object.entries(sheetOverrides)
      .filter(([, values]) => Object.keys(values).length > 0)
      .map(([filename, values]) => ({ filename, sheetOverrides: values }))

  const buildBrandOverridesPayload = (): FileBrandOverride[] =>
    Object.entries(brandOverrides).map(([filename, brand]) => ({ filename, brand }))

  const previewMutation = useMutation({
    mutationFn: (files: File[]) =>
      previewExcelFiles(files, buildSheetOverridesPayload(), buildBrandOverridesPayload()),
    onSuccess: (results) => {
      setPreviewResults(results)
      setConfirmedFull({})
      setCommitResults(null)
      // Prefill a keyword guess for any newly-unresolved key — only if
      // staff hasn't already set (or explicitly cleared) that key, so a
      // re-preview never clobbers a deliberate pick with a guess.
      setSheetOverrides((prev) => {
        const next = { ...prev }
        for (const r of results) {
          if (r.unresolvedSheetMapKeys.length === 0) continue
          const existing = { ...next[r.filename] }
          for (const key of r.unresolvedSheetMapKeys) {
            if (existing[key] == null) {
              const guess = guessSheetForKey(key, r.sheetNames)
              if (guess) existing[key] = guess
            }
          }
          next[r.filename] = existing
        }
        return next
      })
    },
  })

  const commitMutation = useMutation({
    mutationFn: () =>
      commitExcelFiles(
        selectedFiles,
        selectedFiles.map((f) => ({
          filename: f.name,
          confirmedFull: confirmedFull[f.name] ?? {},
        })),
        buildSheetOverridesPayload(),
        buildBrandOverridesPayload(),
      ),
    onSuccess: (results) => {
      setCommitResults(results)
      toastCommitSummary(results)
      setSelectedFiles([])
      setPreviewResults(null)
      setConfirmedFull({})
      setSheetOverrides({})
      setBrandOverrides({})
      // Results render below the fold once the file list clears — scroll
      // them into view so the outcome is visible without manual scrolling.
      requestAnimationFrame(() => {
        importResultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      })
    },
  })

  // Any change to which files are selected makes the current preview (and
  // whatever staff confirmed on it) stale — never let a decision made
  // against one file selection silently carry over to a different one.
  const invalidatePreview = () => {
    setPreviewResults(null)
    setConfirmedFull({})
    setCommitResults(null)
    setSheetOverrides({})
    setBrandOverrides({})
    previewMutation.reset()
    commitMutation.reset()
  }

  const handleFilesPicked = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const allSupported = Array.from(fileList).every((f) => /\.(xlsx|csv)$/i.test(f.name))
    setSnack(allSupported ? "chewing" : "gagging")
    window.clearTimeout(snackTimer.current)
    snackTimer.current = window.setTimeout(() => setSnack(null), 1400)
    setSelectedFiles((prev) => [...prev, ...Array.from(fileList)])
    setFileInputKey((k) => k + 1)
    invalidatePreview()
  }

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
    invalidatePreview()
  }

  const handleStartOver = () => {
    setSelectedFiles([])
    invalidatePreview()
  }

  const handlePreview = () => {
    if (selectedFiles.length === 0) return
    previewMutation.mutate(selectedFiles)
  }

  const handleCommit = () => {
    if (!previewResults) return
    commitMutation.mutate()
  }

  const handleToggleConfirm = (filename: string, table: TableKey, checked: boolean) => {
    setConfirmedFull((prev) => ({
      ...prev,
      [filename]: { ...prev[filename], [table]: checked },
    }))
  }

  const handleSheetOverrideChange = (filename: string, key: SheetMapKey, value: string) => {
    setSheetOverrides((prev) => ({
      ...prev,
      [filename]: { ...prev[filename], [key]: value },
    }))
  }

  const handleBrandOverrideChange = (filename: string, brand: string) => {
    setBrandOverrides((prev) => ({ ...prev, [filename]: brand }))
  }

  // Re-runs preview against the same selectedFiles with whatever's
  // currently in sheetOverrides/brandOverrides — the only way a pending
  // pick actually gets sent; nothing here submits on its own.
  const handleUpdatePreview = () => {
    if (selectedFiles.length === 0) return
    previewMutation.mutate(selectedFiles)
  }

  const hasPreview = previewResults != null
  const needsResolution =
    previewResults?.some((r) => r.brandNotDetected || r.unresolvedSheetMapKeys.length > 0) ?? false
  // A sheet changed on a table that already had one — nothing is sent until
  // staff re-runs the preview.
  const hasPendingSheetChanges =
    previewResults?.some((r) =>
      Object.entries(sheetOverrides[r.filename] ?? {}).some(
        ([key, value]) =>
          !r.unresolvedSheetMapKeys.includes(key as SheetMapKey) &&
          r.sheetMap?.[key as SheetMapKey] !== value,
      ),
    ) ?? false
  const isBusy = previewMutation.isPending || commitMutation.isPending
  const activeError = previewMutation.error ?? commitMutation.error

  const mascotMood: MascotMood = isDragging
    ? "open"
    : snack
      ? snack
      : isBusy
        ? "digesting"
        : commitResults && commitResults.length > 0
          ? commitResults.every((r) => !r.error)
            ? "full"
            : "sick"
          : commitMutation.isError
            ? "sick"
            : selectedFiles.length >= 5
              ? "stuffed"
              : selectedFiles.length > 0
                ? "fed"
                : "hungry"

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/* Page Header */}
      <div>
        <h1 className="text-[28px] font-bold tracking-tight text-foreground sm:text-[32px] leading-tight">
          Data Import
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Upload each brand's daily Excel or CSV report — brand is detected automatically per file.
          Preview first, then commit once you've reviewed what would change.
        </p>
      </div>

      {/* Drop Zone / File Picker */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setIsDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          handleFilesPicked(e.dataTransfer.files)
        }}
        className={cn(
          "group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors",
          isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-primary/[0.02]"
        )}
      >
        <HungryMascot mood={mascotMood} />
        <p className="mt-4 text-sm font-semibold text-foreground">
          {isDragging ? "Drop to add these files" : "Drop Excel or CSV reports here"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          or{" "}
          <span className="font-semibold text-primary underline-offset-2 group-hover:underline">
            browse your files
          </span>{" "}
          · .xlsx or .csv · several brands at once
        </p>
        <input
          key={fileInputKey}
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xlsx,.csv"
          className="hidden"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleFilesPicked(e.target.files)}
        />
      </div>

      {/* How it works — only before anything's picked, so it gets out of
          the way once there are files, previews or results to look at. */}
      {selectedFiles.length === 0 && !hasPreview && !commitResults && (
        <ol className="grid gap-3 sm:grid-cols-3">
          {IMPORT_STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="flex gap-3 rounded-xl border border-border/80 bg-card p-4 shadow-xs">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Step {i + 1}
                </div>
                <div className="text-sm font-semibold text-foreground">{title}</div>
                <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <div className="flex flex-col gap-2">
          {selectedFiles.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5"
            >
              <FileSpreadsheet className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                {file.name}
              </span>
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {(file.size / 1024).toLocaleString(undefined, { maximumFractionDigits: 0 })} KB
              </span>
              <button
                type="button"
                onClick={() => handleRemoveFile(i)}
                title="Remove"
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}

          <div className="mt-1 flex items-center gap-2">
            {!hasPreview ? (
              <Button onClick={handlePreview} disabled={isBusy} className="w-fit gap-1.5">
                {previewMutation.isPending ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Previewing…
                  </>
                ) : (
                  <>
                    <Eye className="size-3.5" />
                    Preview {selectedFiles.length} file{selectedFiles.length > 1 ? "s" : ""}
                  </>
                )}
              </Button>
            ) : (
              <>
                <Button onClick={handleCommit} disabled={isBusy} className="w-fit gap-1.5">
                  {commitMutation.isPending ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Importing…
                    </>
                  ) : (
                    <>
                      <Upload className="size-3.5" />
                      Confirm Import
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleStartOver}
                  disabled={isBusy}
                  className="w-fit gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  Clear All
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Upload-level error (network, auth, etc.) */}
      {activeError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive">
          {activeError instanceof Error ? activeError.message : "Import failed"}
        </div>
      )}

      {/* Preview — nothing saved yet */}
      {previewResults && previewResults.length > 0 && !commitResults && (
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Preview</h2>
              <p className="text-xs text-muted-foreground">
                Nothing has been saved yet. Review what would change below — if a table shows rows
                that look missing, confirm the file is complete for that range before committing.
              </p>
            </div>
            {(needsResolution || hasPendingSheetChanges) && (
              <Button
                onClick={handleUpdatePreview}
                disabled={isBusy}
                variant="outline"
                className="w-fit shrink-0 gap-1.5"
              >
                {previewMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="size-3.5" />
                )}
                Update preview
              </Button>
            )}
          </div>
          {previewResults.map((result, i) => (
            <FileResultCard
              key={`${result.filename}-${i}`}
              result={result}
              mode="preview"
              confirmedFull={confirmedFull[result.filename]}
              onToggleConfirm={(table, checked) => handleToggleConfirm(result.filename, table, checked)}
              sheetOverrideValues={sheetOverrides[result.filename]}
              onSheetOverrideChange={(key, value) => handleSheetOverrideChange(result.filename, key, value)}
              brandOverrideValue={brandOverrides[result.filename]}
              onBrandOverrideChange={(brand) => handleBrandOverrideChange(result.filename, brand)}
            />
          ))}
        </div>
      )}

      {/* Committed results */}
      {commitResults && commitResults.length > 0 && (
        <div ref={importResultsRef} className="flex flex-col gap-3">
          {commitResults.every((r) => !r.error) && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
              <SuccessCheck />
              <div>
                <p className="text-sm font-bold text-foreground">
                  {commitResults.length === 1 ? "File imported" : `All ${commitResults.length} files imported`}
                </p>
                <p className="text-xs text-muted-foreground">The pages that use this data are already up to date.</p>
              </div>
            </div>
          )}
          <h2 className="text-sm font-bold text-foreground">Import Results</h2>
          {commitResults.map((result, i) => (
            <FileResultCard key={`${result.filename}-${i}`} result={result} mode="committed" />
          ))}
        </div>
      )}
    </div>
  )
}
