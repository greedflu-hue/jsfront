import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { fetchTodayFocusDetail, type TodayFocusSeriesKey } from "@/shared/api/today-focus"

export interface BrandDaily {
  /** YYYY-MM-DD for day 1 … the selected day. */
  days: string[]
  series: Partial<Record<TodayFocusSeriesKey, number[]>>
  /** One display line per item. */
  events: string[]
  promotions: string[]
}

type Item = Record<string, unknown>

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null)

function pick(item: Item, keys: string[]): string | null {
  for (const k of keys) {
    const v = str(item[k])
    if (v) return v
  }
  return null
}

/** "HH:MM" from a "…THH:MM…" timestamp or an already-short time string. */
function timeOf(item: Item): string | null {
  const raw = pick(item, ["time", "startTime", "startedAt", "startAt"])
  if (!raw) return null
  const m = raw.match(/(\d{2}:\d{2})/)
  return m ? m[1] : raw
}

function platformOf(item: Item): string | null {
  const p = pick(item, ["platform"])
  if (!p) return null
  return p.toLowerCase() === "tiktok" ? "TikTok" : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
}

// events/promotions on GET /today-focus/:brand/detail have only been seen
// empty so far — their item shape isn't confirmed. Render strings as-is
// and build a line from the usual field names for objects, so whatever
// the backend settles on shows up instead of breaking the view.
function eventLine(raw: unknown): string {
  if (typeof raw === "string") return raw
  if (!raw || typeof raw !== "object") return String(raw)
  const item = raw as Item
  const title =
    pick(item, ["label", "title", "name"]) ??
    [pick(item, ["type", "kind"]), pick(item, ["creatorAccountName", "host", "mcName"])]
      .filter(Boolean)
      .join(" · ") ??
    ""
  const time = timeOf(item)
  const platform = platformOf(item)
  const campaign = pick(item, ["campaign", "campaignName"])
  return [
    [title || "Live", time && `@${time}`, platform && `(${platform})`].filter(Boolean).join(" "),
    campaign,
  ]
    .filter(Boolean)
    .join(" · ")
}

function promotionLine(raw: unknown): string {
  if (typeof raw === "string") return raw
  if (!raw || typeof raw !== "object") return String(raw)
  const item = raw as Item
  const name = pick(item, ["campaignName", "name", "title", "label"]) ?? "Promotion"
  const platform = platformOf(item)
  const detail = pick(item, ["discountDetail", "detail", "description"])
  return [[name, platform && `(${platform})`].filter(Boolean).join(" "), detail].filter(Boolean).join(" · ")
}

/**
 * Everything the brand detail view shows for `date` (YYYY-MM-DD), from
 * one call to GET /today-focus/:brand/detail: daily series for day 1 →
 * `date`, plus that day's events and promotions.
 */
export function useBrandDaily(brand: string, date: string) {
  const detail = useQuery({
    queryKey: ["today-focus-detail", brand, date],
    queryFn: () => fetchTodayFocusDetail(brand, date),
    // Switching brand or day keeps the last one's chart and lists on
    // screen (dimmed) instead of dropping back to skeletons.
    placeholderData: keepPreviousData,
  })

  const data: BrandDaily = {
    days: detail.data?.days ?? [],
    series: detail.data?.series ?? {},
    events: (detail.data?.events ?? []).map(eventLine),
    promotions: (detail.data?.promotions ?? []).map(promotionLine),
  }

  return {
    data,
    isLoading: detail.isLoading,
    /** Still showing the previous brand/day while the new one loads. */
    isStale: detail.isPlaceholderData,
    /** Which brand/day `data` actually is — changes only once new data lands (keys the chart's reveal). */
    dataKey: `${detail.data?.brand ?? ""}-${data.days.at(-1) ?? ""}`,
    error: detail.error,
    refetch: detail.refetch,
  }
}
