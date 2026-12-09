import { axiosInstance } from "./axios-instance"

// Mirrors jsw-sales-ops/core's UpsertSummary (features/importer/upsert-helpers.ts).
export interface UpsertSummary {
  inserted: number
  updated: number
  // A matched row whose value in the file is identical to what's already
  // stored — no write happened. Split from `updated` so a re-preview of
  // an unchanged file reads as "0 new, 0 updated, N unchanged", not "N
  // updated" every time.
  unchanged: number
  skipped: number
  // The actual row(s) behind a few of the skips above — a reason string
  // alone doesn't show which columns WERE filled in, which is usually
  // what actually answers "what's wrong with this row." Capped, not
  // one-per-skip.
  skippedReasons: string[]
  skippedSamples: Record<string, unknown>[]
}

// The 6 tables an upload can touch — mirrors jsw-sales-ops/core's
// TABLE_KEYS (features/importer/importer.service.ts). Only the ones a
// given brand's sheet actually produced rows for are present on a given
// FileImportResult.
export type TableKey =
  | "creators"
  | "dailySalesEntries"
  | "officialLiveSessions"
  | "affiliateLiveSessions"
  | "contentPosts"
  | "kolPerformanceEntries"

// One clean_*.py sheet a brand needs to identify — mirrors jsw-sales-ops/
// core's SHEET_MAP_KEYS (features/importer/importer.service.ts). A finer
// space than TableKey: live sessions splits into 3 (one script call, but
// affiliate's paid/unpaid combine into the single affiliateLiveSessions
// table).
export type SheetMapKey =
  | "daily_sales"
  | "content_posts"
  | "creators"
  | "kol_performance"
  | "live_official"
  | "live_affiliate_paid"
  | "live_affiliate_unpaid"

// One existing DB row that looks "missing" from this upload within its
// table's detected date/period range — a candidate for removal once the
// caller confirms the upload is complete for that range. `summary` is a
// few display fields, not the full row.
export interface DeletionCandidate {
  id: string
  summary: Record<string, unknown>
}

// Mirrors jsw-sales-ops/core's TableResult (features/importer/importer.service.ts).
export interface TableResult extends UpsertSummary {
  // Auto-detected date/period coverage of this upload's rows for this
  // table, or null if this table doesn't participate in delete-
  // reconciliation at all (creators — master data, not a periodic log)
  // or had zero rows this upload.
  scope: { from: string; to: string } | null
  // Existing rows in `scope` that weren't found in this upload, or null
  // when `scope` is null. An empty array means the upload already covers
  // everything on file for that range — nothing at risk.
  deletionCandidates: DeletionCandidate[] | null
  // Only set on a real (non-preview) commit where this table's upload was
  // confirmed complete for `scope` — how many deletionCandidates actually
  // got removed.
  deleted?: number
}

// Mirrors jsw-sales-ops/core's FileImportResult (features/importer/importer.service.ts).
export interface FileImportResult {
  filename: string
  brand: string | null
  error: string | null
  results: Partial<Record<TableKey, TableResult>>
  // First few parsed rows per table, straight out of the sheet (before
  // upsert) — for eyeballing that the right columns landed in the right
  // fields, not just trusting the counts.
  samples: Partial<Record<TableKey, Record<string, unknown>[]>>
  warnings: Record<string, unknown>
  // This file's actual sheet names — options for the sheet-mapping picker
  // below, no separate round-trip needed.
  sheetNames: string[]
  // Sheet-map keys this brand has no resolved sheet for yet — a key here
  // has NO entry in `results` this run (not "zero rows", genuinely not
  // attempted). Render a picker for each; empty once every key is
  // resolved or explicitly marked "not_used".
  unresolvedSheetMapKeys: SheetMapKey[]
  // The sheet each key reads from on this run (a real sheet name in this file,
  // or "not_used") — what the backend used after layering this request's
  // overrides over the brand's saved map. A key missing here is unresolved.
  // Optional: older backends don't send it.
  sheetMap?: Partial<Record<SheetMapKey, string>>
  // Sheet names in this file not accounted for by this brand's known
  // mapping at all (not counting "not_used"). Informational — catches a
  // "not_used" key that quietly starts having real data under a sheet
  // nobody's mapped yet.
  unknownSheets: string[]
  // True when neither the filename nor any sheet name carried a
  // recognizable brand alias — show a manual brand picker (fetchBrands)
  // rather than treating this like an ordinary error.
  brandNotDetected: boolean
}

// What /import/commit needs alongside the (re-submitted) files, one entry
// per file in the same order — the backend rejects a mismatch by filename
// or count (see importer.controller.ts's desync guard; there's no server-
// side session tying a commit back to the preview that produced it).
export interface FileDecisions {
  filename: string
  confirmedFull: Partial<Record<TableKey, boolean>>
}

// Human-supplied sheet-name resolution for one file, one request only —
// value is a real sheet name from that file's own sheetNames, or the
// literal "not_used". Confirmed choices persist server-side on a real
// commit, so the same brand won't need remapping on its next upload.
export interface FileSheetOverrides {
  filename: string
  sheetOverrides: Partial<Record<SheetMapKey, string>>
}

// Manual brand pick for a file whose brand couldn't be auto-detected —
// see FileImportResult.brandNotDetected.
export interface FileBrandOverride {
  filename: string
  brand: string
}

// POST /import/preview on jsw-sales-ops/core — parses and matches for
// real (so counts/deletion candidates are accurate) but writes nothing.
// Brand is auto-detected per file server-side unless brandOverrides picks
// one manually (see FileImportResult.brandNotDetected); sheetOverrides
// resolves any unresolvedSheetMapKeys from a prior preview. Up to 10
// files, 25MB each (same limits the backend enforces).
export async function previewExcelFiles(
  files: File[],
  sheetOverrides: FileSheetOverrides[] = [],
  brandOverrides: FileBrandOverride[] = [],
): Promise<FileImportResult[]> {
  const formData = new FormData()
  for (const file of files) formData.append("files", file)
  if (sheetOverrides.length > 0) formData.append("sheetOverrides", JSON.stringify(sheetOverrides))
  if (brandOverrides.length > 0) formData.append("brandOverrides", JSON.stringify(brandOverrides))

  const { data } = await axiosInstance.post<{ results: FileImportResult[] }>(
    "/import/preview",
    formData,
  )
  return data.results
}

// POST /import/commit — re-submits the SAME files a prior previewExcelFiles
// call used (no server-side session), plus each file's per-table "is this
// the complete data for the detected range" confirmations. A table is only
// ever reconciled (missing rows removed) where its confirmedFull is
// explicitly true — never inferred. sheetOverrides/brandOverrides should
// carry the SAME confirmed values the preview resolved with — a confirmed
// sheetOverride persists server-side into that brand's mapping so its next
// upload resolves automatically.
export async function commitExcelFiles(
  files: File[],
  decisions: FileDecisions[],
  sheetOverrides: FileSheetOverrides[] = [],
  brandOverrides: FileBrandOverride[] = [],
): Promise<FileImportResult[]> {
  const formData = new FormData()
  for (const file of files) formData.append("files", file)
  formData.append("decisions", JSON.stringify(decisions))
  if (sheetOverrides.length > 0) formData.append("sheetOverrides", JSON.stringify(sheetOverrides))
  if (brandOverrides.length > 0) formData.append("brandOverrides", JSON.stringify(brandOverrides))

  const { data } = await axiosInstance.post<{ results: FileImportResult[] }>(
    "/import/commit",
    formData,
  )
  return data.results
}

