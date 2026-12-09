import { TableEmptyRow } from "@/shared/ui/table-empty-row"
import { useBrandName } from "@/shared/model/brands"

interface SpecialAffiliateCreatorsViewProps {
  brand: string
}

const COLUMNS = [
  "Month",
  "Account Name",
  "Creator's Cost",
  "Commission (8%)",
  "Ads Cost",
  "Total Cost",
  "GMV",
  "Best Selling SKU",
  "SKU (฿)",
]

/**
 * No API behind this report yet, so it shows its table frame with an
 * empty state rather than sample numbers that could pass for real ones.
 * When an endpoint lands: fetch per brand, render the rows here (with
 * TableSkeletonRows/TableErrorRow like the other tabs), bring back the
 * account switcher, and put GmvVsCostChart under the table.
 */
export function SpecialAffiliateCreatorsView({ brand }: SpecialAffiliateCreatorsViewProps) {
  const brandName = useBrandName()
  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border/80 bg-card p-6 shadow-xs">
      <div>
        <h2 className="text-base font-bold text-foreground">
          Special Affiliate Creators Performance — {brandName(brand)}
        </h2>
        <p className="text-xs text-muted-foreground">Cost vs GMV per creator, monthly</p>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-border/80 bg-card shadow-xs">
        <div className="overflow-auto">
          <table className="sticky-first-col w-full min-w-[880px] text-left text-xs">
            <thead>
              <tr className="border-b border-border/80 bg-muted/20 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                {COLUMNS.map((c) => (
                  <th key={c} className="py-3.5 px-4">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <TableEmptyRow columns={COLUMNS.length} title="No Special Affiliate Data Yet" description="This report isn't connected to live data yet." />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
