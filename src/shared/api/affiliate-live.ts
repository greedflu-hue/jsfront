import { axiosInstance } from "./axios-instance"

// Mirrors jsw-sales-ops/core's GET /affiliate-live response — one row per
// scheduled/aired affiliate live session. Timestamps carry a "Z" suffix but
// jsw-sales-ops/core doesn't do a real UTC conversion here — the hours are
// already the intended display time, same as Official Live.
export interface AffiliateLiveSession {
  id: string
  brand: string
  platform: string
  campaign: string
  entryDate: string
  // Both null together means the slot is booked but the time hasn't been
  // filled in on the sheet yet — entryDate is still the real date.
  startedAt: string | null
  endedAt: string | null
  isPaid: boolean
  cost: number | null
  status: string
  revenue: number | null
  viewers: number | null
  avgViewDurationSec: number | null
  commentRate: number | null
  tapThroughRate: number | null
  orderRate: number | null
  remarks: string | null
  creatorAccountName: string | null
  // Set server-side on every write; updatedBy is already a display name,
  // and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
}

export async function fetchAffiliateLiveSessions(params?: {
  brand?: string
  platform?: string
  startDate?: string
  endDate?: string
}): Promise<AffiliateLiveSession[]> {
  const { data } = await axiosInstance.get<AffiliateLiveSession[]>("/affiliate-live", { params })
  return data
}
