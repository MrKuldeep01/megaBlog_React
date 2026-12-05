const config = {
  // Same-origin "/api" on Vercel and in dev (Vite proxies it to the local server).
  apiUrl: import.meta.env.VITE_API_URL || "/api",
  tinymcekey: String(import.meta.env.VITE_TINYMCE_KEY),
};

export default config;
