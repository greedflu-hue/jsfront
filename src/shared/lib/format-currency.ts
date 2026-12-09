// Backend currency/rate fields (GMV, revenue, expense, budget, spend...)
// can carry real decimals — rounding them away before display (or letting
// bare toLocaleString() show 0-3 decimals inconsistently) loses precision
// the API actually sent. Always show exactly 2 decimal places instead.
export function formatCurrency(value: number): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
