import config from "../../config/env";

// Single fetch wrapper every service uses: sends the auth cookie, encodes
// JSON (or passes FormData through), and throws Error(message) on non-2xx.
export async function request(path, { method = "GET", body } = {}) {
  const isForm = body instanceof FormData;
  const response = await fetch(`${config.apiUrl}${path}`, {
    method,
    credentials: "include",
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body && !isForm ? JSON.stringify(body) : body,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
