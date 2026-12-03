/** Map domain status strings to .oc-status modifier classes. */
export function statusClass(status) {
  const value = String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  if (["pending", "submitted", "open", "in_progress"].includes(value)) {
    return "oc-status oc-status--pending";
  }
  if (["approved", "active", "completed", "available", "resolved", "yes"].includes(value)) {
    return "oc-status oc-status--approved";
  }
  if (["denied", "cancelled", "canceled", "retired", "inactive", "maintenance", "no"].includes(value)) {
    return "oc-status oc-status--denied";
  }
  return "oc-status oc-status--pending";
}
