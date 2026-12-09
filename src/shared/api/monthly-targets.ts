import { axiosInstance } from "./axios-instance"

/**
 * One row of GET /monthly-targets — a brand's online targets for one
 * month. Confirmed live 2026-10-02. The same fields feed Today's Focus
 * (revenue/KOL targets and the planned budget behind Budget Used).
 */
export interface MonthlyTargetApiModel {
  id: string
  /** Brand code, e.g. "RDL". */
  brand: string
  /** First day of the month, YYYY-MM-01. */
  periodMonth: string
  revenueTarget: number
  kolCountTarget: number | null
  mktBudgetPlanned: number | null
  // Set server-side on every write; updatedBy is already a display name,
  // and null for rows that came in through import rather than a user.
  updatedBy: string | null
  updatedAt: string | null
}

export type MonthlyTargetWritePayload = Omit<MonthlyTargetApiModel, "id" | "updatedBy" | "updatedAt">

export async function fetchMonthlyTargets(): Promise<MonthlyTargetApiModel[]> {
  const { data } = await axiosInstance.get<MonthlyTargetApiModel[] | { data: MonthlyTargetApiModel[] }>(
    "/monthly-targets"
  )
  // Seen as a bare list; tolerate a { data, count } envelope too.
  return Array.isArray(data) ? data : (data.data ?? [])
}

export async function createMonthlyTarget(payload: MonthlyTargetWritePayload): Promise<MonthlyTargetApiModel> {
  const { data } = await axiosInstance.post<MonthlyTargetApiModel>("/monthly-targets", payload)
  return data
}

export async function updateMonthlyTarget(
  id: string,
  payload: Partial<MonthlyTargetWritePayload>
): Promise<MonthlyTargetApiModel> {
  const { data } = await axiosInstance.patch<MonthlyTargetApiModel>(`/monthly-targets/${id}`, payload)
  return data
}

export async function deleteMonthlyTarget(id: string): Promise<void> {
  await axiosInstance.delete(`/monthly-targets/${id}`)
}
