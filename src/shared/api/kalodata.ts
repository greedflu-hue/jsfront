import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

const path = "/kalodata/tracked-creators"
export interface Ranking {
  score: number
  grade: string | null
  rank: number | null
  sampleSize: number
  components: { revenue: number; sales: number; efficiency: number }
}
export interface TrackedCreator {
  id: string
  creator_id: string
  region: string
  language: string
  currency: string
  date_range: string
  resolvedRange: string | null
  data: Record<string, unknown>
  lastSyncedAt: string
  syncStatus: "ok" | "error"
  eligible: boolean
  ranking: Ranking | null
  avatarUpdatedAt: string | null
}
interface Aggregate {
  total: number
  average: number | null
  count: number
}
export interface CreatorSummary {
  currentCount: number
  staleCount: number
  rankingCount: number
  revenue: Aggregate
  sales: Aggregate
  views: Aggregate
  efficiency: { value: number | null; count: number }
}
export interface SyncRun {
  id: string
  status: string
  dateRange: string
  resolvedRange: string
  total: number
  succeeded: number
  failed: number
  error: string | null
  startedAt: string
  finishedAt: string | null
}
export interface KalodataSettings {
  revision: number
  date_range: string
  activeRun: SyncRun | null
  publishedRun: SyncRun | null
  nextSyncAt: string
  creatorCount: number
  estimates: {
    monthlyCredits: number
    periodChangeCredits: number
    monthlyBudget: number
  }
}
export async function fetchTrackedCreators(
  params: PaginationParams,
  signal?: AbortSignal
) {
  return (
    await axiosInstance.get<
      Paginated<TrackedCreator> & { summary: CreatorSummary }
    >(path, { params, signal })
  ).data
}
export async function trackCreator(input: { creator_id: string }) {
  return (await axiosInstance.post<TrackedCreator>(path, input)).data
}
export async function removeTrackedCreator(id: string): Promise<void> {
  await axiosInstance.delete(`${path}/${id}`)
}
export async function fetchKalodataSettings(signal?: AbortSignal) {
  return (
    await axiosInstance.get<KalodataSettings>("/kalodata/settings", { signal })
  ).data
}
export async function updateKalodataSettings(
  date_range: string,
  revision: number
) {
  return (
    await axiosInstance.patch<{ runId: string | null }>("/kalodata/settings", {
      date_range,
      revision
    })
  ).data
}
export async function fetchSavedAvatar(id: string, signal?: AbortSignal) {
  return (
    await axiosInstance.get<Blob>(`${path}/${id}/avatar`, {
      responseType: "blob",
      signal
    })
  ).data
}

export async function uploadCreatorAvatar(id: string, file: File) {
  const body = new FormData()
  body.append("file", file)
  await axiosInstance.put(`${path}/${id}/avatar`, body)
}

export async function removeCreatorAvatar(id: string) {
  await axiosInstance.delete(`${path}/${id}/avatar`)
}
