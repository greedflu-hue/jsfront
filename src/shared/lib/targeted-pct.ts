/**
 * Actual and target summed over only the brands that set a target, plus
 * how many did. Summing every brand's actual against the targets a few
 * brands set inflates the % — e.g. 55K spent across all brands ÷ one
 * brand's 1.2K budget read as 4592%.
 */
export function targetedTotals<T>(
  rows: T[],
  actual: (row: T) => number,
  target: (row: T) => number | null,
): { actual: number; target: number; count: number } {
  let actualSum = 0
  let targetSum = 0
  let count = 0
  for (const row of rows) {
    const t = target(row)
    if (!t) continue
    actualSum += actual(row)
    targetSum += t
    count++
  }
  return { actual: actualSum, target: targetSum, count }
}

/** Achievement % for a Total (see targetedTotals). Null when no brand has a target. */
export function targetedPct<T>(
  rows: T[],
  actual: (row: T) => number,
  target: (row: T) => number | null,
): number | null {
  const t = targetedTotals(rows, actual, target)
  return t.target ? (t.actual / t.target) * 100 : null
}
