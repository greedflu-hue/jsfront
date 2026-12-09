import { axiosInstance } from "./axios-instance"

// Mirrors jsw-sales-ops/core's MeDto (features/me/me.controller.ts) —
// the signed-in user. Name/email/department added 2026-10-02;
// firstName/lastName seen on GET /me 2026-10-19.
export interface MeApiModel {
  email: string
  fullName: string
  firstName?: string
  lastName?: string
  /** Role key, e.g. "marketing" — see ROLE_LABEL in ./users. */
  role: string
  department: string
}

export async function fetchMe(): Promise<MeApiModel> {
  const { data } = await axiosInstance.get<MeApiModel>("/me")
  return data
}

// PATCH /me only accepts the name fields (its whitelist rejects email,
// role, department — those stay admin-only). fullName is sent alongside
// first/last so the combined name /me returns can't drift from them.
export interface UpdateMeInput {
  firstName: string
  lastName: string
}

export async function updateMe(input: UpdateMeInput): Promise<MeApiModel> {
  const fullName = [input.firstName, input.lastName].filter(Boolean).join(" ")
  const { data } = await axiosInstance.patch<MeApiModel>("/me", { ...input, fullName })
  return data
}
