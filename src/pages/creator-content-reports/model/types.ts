/** One month of a Special Affiliate creator account — the shape the table and GMV vs Cost chart render. */
export type CreatorMonthlyRow = {
  month: string
  accountName: string
  creatorCost: string
  commission: string
  adsCost: string
  totalCost: string
  gmv: string
  bestSellingSku: string
  skuPrice: string
  rawGmv: number
  rawTotalCost: number
}

export const CREATOR_REPORTS_TABS = [
  { id: "special_affiliate", label: "Special Affiliate Creators" },
  { id: "top_paid_kols", label: "Top 3 Paid KOLs" },
  { id: "top_barter", label: "Top 3 Barter" },
  { id: "top_official_videos", label: "Top 3 Official Videos" },
  { id: "top_official_posts", label: "Top 3 Official Posts" },
]
