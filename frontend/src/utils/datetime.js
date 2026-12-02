function pad(part) {
  return String(part).padStart(2, "0");
}

export function toDateOnly(value) {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toTimeOnly(value) {
  if (!value) {
    return "";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Build a local Date from a date value + "HH:mm" time string. */
export function composeLocalDate(dateValue, timeValue) {
  const datePart = toDateOnly(dateValue);
  if (!datePart || !timeValue) {
    return null;
  }
  const date = new Date(`${datePart}T${timeValue}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Same as composeLocalDate, but returns an ISO string (or null). */
export function composeLocalIso(dateValue, timeValue) {
  const date = composeLocalDate(dateValue, timeValue);
  return date ? date.toISOString() : null;
}
