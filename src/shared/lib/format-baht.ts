import { formatCurrency } from "./format-currency"

/** Compact baht for tight cells and axis ticks: ฿2.1M, ฿320K, ฿950. */
export function formatBahtCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `฿${trimZero((value / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2))}M`
  if (abs >= 1_000) return `฿${trimZero((value / 1_000).toFixed(abs >= 100_000 ? 0 : 1))}K`
  return `฿${Math.round(value).toLocaleString()}`
}

/** Full baht with 2 decimals — for hover titles behind the compact figures. */
export function formatBahtFull(value: number): string {
  return `฿${formatCurrency(value)}`
}

function trimZero(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s
}
