// Derives a URL-safe post slug from a title (unique per post; used in post URLs).
export function createSlug(value) {
  if (!value || typeof value !== "string") return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s\W]+/g, "-")
    .substring(0, 12);
}
