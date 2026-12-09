import { axiosInstance } from "./axios-instance"

// Mirrors jsw-sales-ops/core's GET /official-live response — one row per
// scheduled/aired live session. Timestamps carry a "Z" suffix but the
// hours are the intended display time (not a real UTC conversion), so
// consumers should read them with UTC getters, not local ones.
export interface OfficialLiveSession {
  id: string
  brand: string
  platform: string
  campaign: string
  entryDate: string
  // Both null together means the slot is booked but the time hasn't been
  // filled in on the sheet yet — entryDate is still the real date.
  startedAt: string | null
  endedAt: string | null
  mcName: string | null
  mcCost: number | null
  status: string
  revenue: number | null
  viewers: number | null
  avgViewDurationSec: number | null
  commentRate: number | null
  // Tap-through shown on the live's own preview card, separate from the
  // in-live tapThroughRate.
  tapThroughRatePreview: number | null
  tapThroughRate: number | null
  orderRate: number | null
  remarks: string | null
  // Set server-side on every write; updatedBy is already a display name,
  // and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
}

export async function fetchOfficialLiveSessions(params?: {
  brand?: string
  platform?: string
  startDate?: string
  endDate?: string
}): Promise<OfficialLiveSession[]> {
  const { data } = await axiosInstance.get<OfficialLiveSession[]>("/official-live", { params })
  return data
}
