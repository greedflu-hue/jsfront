/** Every department the app knows, by URL segment (/fda, /hr, …). */
export const DEPARTMENT_LABELS: Record<string, string> = {
  marketing: "Marketing",
  fda: "FDA",
  import: "Import",
  bd: "Business Development",
  accounting: "Accounting",
  hr: "Human Resources",
  sales: "Sales",
  operations: "Operations",
  warehouse: "Warehouse",
}

/** Whether a URL segment is a real department — guards the /$department routes. */
export function isDepartment(segment: string): boolean {
  return Object.hasOwn(DEPARTMENT_LABELS, segment)
}
