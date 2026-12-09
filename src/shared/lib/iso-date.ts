// Shared by DateRangeFilter and CompareFilter — both pick dates with the
// same react-day-picker Calendar and need the same ISO "YYYY-MM-DD" <-> Date
// conversion.
export function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function formatDisplayDate(value: string): string {
  const date = parseIsoDate(value)
  if (!date) return ""
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const WEEKDAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// A plain "YYYY-MM-DD" is read as a local date (new Date() would treat it
// as UTC midnight); anything else (a Date, a full ISO timestamp) as-is.
function toDate(value: string | Date): Date | undefined {
  if (value instanceof Date) return isNaN(value.getTime()) ? undefined : value
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseIsoDate(value) : new Date(value)
  return d && !isNaN(d.getTime()) ? d : undefined
}

// The app's one display format for dates outside the date pickers (which
// use formatDisplayDate's dd/mm/yyyy). Built by hand rather than with
// toLocaleDateString, whose en-GB output varies by browser ("Sept").

/** "5 Oct 2026", or "5 Oct" with year: false. Unparseable input comes back unchanged. */
export function formatShortDate(value: string | Date, { year = true }: { year?: boolean } = {}): string {
  const d = toDate(value)
  if (!d) return typeof value === "string" ? value : ""
  const base = `${d.getDate()} ${MONTH_ABBR[d.getMonth()]}`
  return year ? `${base} ${d.getFullYear()}` : base
}

/** "8 Oct 2026, 14:30" — full timestamp for "last updated" hover titles and modal footers. */
export function formatDateTime(value: string | Date): string {
  const d = toDate(value)
  if (!d) return typeof value === "string" ? value : ""
  return `${formatShortDate(d)}, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
}

/** "Mon 5 Oct 2026" — date-group headers and detail views. */
export function formatDayDate(value: string | Date): string {
  const d = toDate(value)
  if (!d) return typeof value === "string" ? value : ""
  return `${WEEKDAY_ABBR[d.getDay()]} ${formatShortDate(d)}`
}

/** "Oct 2026" */
export function formatMonthYear(value: string | Date): string {
  const d = toDate(value)
  if (!d) return typeof value === "string" ? value : ""
  return `${MONTH_ABBR[d.getMonth()]} ${d.getFullYear()}`
}

/**
 * "Just now" / "5m ago" / "3h ago" / "2d ago" — a compact "how fresh is
 * this" label for tight table cells. Past a week it falls back to the
 * date itself ("8 Oct", with the year only when it isn't this year),
 * since "45d ago" makes the reader do arithmetic.
 */
export function formatRelativeTime(value: string | Date, now: Date = new Date()): string {
  const d = toDate(value)
  if (!d) return typeof value === "string" ? value : ""
  const minutes = Math.floor((now.getTime() - d.getTime()) / 60_000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatShortDate(d, { year: d.getFullYear() !== now.getFullYear() })
}
