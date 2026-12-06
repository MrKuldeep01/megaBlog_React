// Locale date for cards/comments: "6 Dec 2026" (+ 12-hour time with
// { withTime: true }: "6 Dec 2026, 2:05 PM"). AM/PM is upper-cased because some
// locales print "pm".
export function formatDate(value, { withTime = false } = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const text = date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime && { hour: "numeric", minute: "2-digit", hour12: true }),
  });
  return withTime ? text.replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase()) : text;
}
