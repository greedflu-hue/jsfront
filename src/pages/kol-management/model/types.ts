export type KolPlatform = "Facebook" | "Instagram" | "TikTok" | "Lemon8" | "Shopee"
export type KolTier = "Nano" | "Micro" | "Macro" | "Mega"

export interface Kol {
  id: string
  account: string
  followers: number
  tier: KolTier
  channel: KolPlatform
  pic: string
}
