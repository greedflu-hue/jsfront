import { formatDateTime } from "@/shared/lib/iso-date"
import { RelativeTime } from "@/shared/ui/relative-time"

/**
 * Table cell content for a row's last write: who on top, "3h ago" under it
 * (full timestamp on hover). Rows that came in through import have a time
 * but no user, so the time still shows under the "—".
 */
export function UpdatedByCell({ by, at }: { by?: string | null; at?: string | null }) {
  return (
    <>
      {by || "—"}
      {at && (
        <RelativeTime
          value={at}
          title={formatDateTime(at)}
          className="block w-fit text-[11px] whitespace-nowrap text-muted-foreground"
        />
      )}
    </>
  )
}
