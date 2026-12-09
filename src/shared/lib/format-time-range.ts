// Existing records can carry a "Start–End" time range with no spacing
// around the dash (e.g. "20.00-22.00", typed directly against the API) —
// space it out for readability wherever one is displayed, without
// touching the underlying stored value.
export function formatTimeRange(value: string): string {
  return value.replace(/\s*[–-]\s*/, " - ")
}
