import { usersService } from "../backend";
import { queryCache } from "../cache";

const MINUTE = 60 * 1000;

// Public profile data, keyed by user id. The signed-in user's own profile is
// authQueries.me() ("user:me"), which App.jsx mirrors into Redux.
export const userKeys = {
  all: "users:",
  profile: (id) => `users:profile:${id}`,
  posts: (id) => `users:posts:${id}`,
};

export const userQueries = {
  // { user, postCount }: persisted briefly so revisits render instantly.
  profile: (id) => ({
    key: userKeys.profile(id),
    fetcher: ({ signal }) => usersService.getProfile(id, { signal }),
    staleTime: MINUTE,
    persist: { ttl: 10 * MINUTE },
  }),
  // { posts, nextCursor }: public posts only, memory cache.
  posts: (id) => ({
    key: userKeys.posts(id),
    fetcher: ({ signal }) => usersService.listUserPosts(id, { signal }),
    staleTime: 30 * 1000,
  }),
};

// After a profile/avatar change or a post write: refetch public profile data when next shown.
export function invalidateUserProfile(id) {
  queryCache.invalidate(id ? userKeys.profile(id) : userKeys.all);
  if (id) queryCache.invalidate(userKeys.posts(id));
}
