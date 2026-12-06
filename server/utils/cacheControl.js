// Cache-Control policy. Post responses carry viewer-specific fields
// (likedByMe, repostedByMe), and Vercel's CDN does not key on cookies, so API
// responses are never stored in shared caches. Speed comes from the client
// cache (src/api/cache) instead.
export const CACHE_POLICY = {
  PRIVATE: "private, no-store",
};

export function setPrivateCache(res) {
  res.set("Cache-Control", CACHE_POLICY.PRIVATE);
}
