import { authService } from "../backend";

const DAY = 24 * 60 * 60 * 1000;

export const authKeys = {
  me: "user:me",
};

export const authQueries = {
  // Current user's profile summary (or null). Persisted so the app can render
  // the signed-in shell instantly; always revalidated on load (staleTime 0).
  me: () => ({
    key: authKeys.me,
    fetcher: ({ signal }) => authService.getCurrentUser({ signal }),
    staleTime: 0,
    persist: { ttl: 7 * DAY },
  }),
};
