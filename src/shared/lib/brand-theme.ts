// Per-brand accent color for grouped tables (Official Live, Affiliate
// Live, …) — picked freely, not tied to any brand identity, just needs to
// be stable across re-renders and consistent between pages, so it's a
// deterministic pick from a fixed palette (same brand → same color
// everywhere) rather than re-randomized per page/render.
//
// bg is an opacity tint (not a fixed -50 swatch) so every hue comes out
// equally faint regardless of how saturated that color family's own "50"
// shade happens to be — a flat, full-width -50 fill reads as too strong
// once it's the background of an entire row. bar is a border- (not bg-)
// color — it's meant to pair with a border-l-4 utility for a thin left
// accent stripe; using bg- there paints the whole cell solid instead.
const BRAND_THEMES = [
  { bg: "bg-violet-500/5 dark:bg-violet-500/10", bar: "border-violet-500", badge: "bg-violet-500" },
  { bg: "bg-emerald-500/5 dark:bg-emerald-500/10", bar: "border-emerald-500", badge: "bg-emerald-500" },
  { bg: "bg-teal-500/5 dark:bg-teal-500/10", bar: "border-teal-500", badge: "bg-teal-500" },
  { bg: "bg-amber-500/5 dark:bg-amber-500/10", bar: "border-amber-500", badge: "bg-amber-500" },
  { bg: "bg-pink-500/5 dark:bg-pink-500/10", bar: "border-pink-500", badge: "bg-pink-500" },
  { bg: "bg-blue-500/5 dark:bg-blue-500/10", bar: "border-blue-500", badge: "bg-blue-500" },
  { bg: "bg-yellow-500/5 dark:bg-yellow-500/10", bar: "border-yellow-500", badge: "bg-yellow-500" },
  { bg: "bg-cyan-500/5 dark:bg-cyan-500/10", bar: "border-cyan-500", badge: "bg-cyan-500" },
]

export function brandTheme(brand: string) {
  let hash = 0
  for (let i = 0; i < brand.length; i++) hash = (hash * 31 + brand.charCodeAt(i)) | 0
  return BRAND_THEMES[Math.abs(hash) % BRAND_THEMES.length]
}

// A short badge label for brands whose name is already >3 letters — no
// live "abbreviation" field exists on the brand model, so this is just a
// display nicety with a sane fallback for any brand not listed here.
const BRAND_BADGE_ABBR: Record<string, string> = {
  Dinto: "DTO",
  Laka: "LKA",
  Shugar: "SGR",
}
export function brandBadgeLabel(brand: string): string {
  return BRAND_BADGE_ABBR[brand] ?? brand.slice(0, 3).toUpperCase()
}
