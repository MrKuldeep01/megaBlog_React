import { postsService } from "../backend";
import { queryCache } from "../cache";
import { interactionKeys } from "./interactions.queries";

const MINUTE = 60 * 1000;

// Cache keys for posts. Single posts can be private, so they're cleared on
// logout too (see clearUserCache in ./index.js).
export const postKeys = {
  all: "posts:",
  list: "posts:list",
  details: "posts:detail:",
  detail: (slug) => `posts:detail:${slug}`,
  mine: "user:posts",
};

// Query definitions: key + fetcher + cache policy, consumed by useQuery().
export const postQueries = {
  // Public list: persisted so a returning visitor sees posts instantly.
  list: () => ({
    key: postKeys.list,
    fetcher: ({ signal }) => postsService.listPosts({ signal }),
    staleTime: 30 * 1000,
    persist: { ttl: 10 * MINUTE },
  }),
  // The user's own posts: memory only.
  mine: () => ({
    key: postKeys.mine,
    fetcher: ({ signal }) => postsService.listMyPosts({ signal }),
    staleTime: 30 * 1000,
  }),
  // One post: persisted briefly.
  detail: (slug) => ({
    key: postKeys.detail(slug),
    fetcher: ({ signal }) => postsService.getPost(slug, { signal }),
    staleTime: MINUTE,
    persist: { ttl: 5 * MINUTE },
  }),
};

// After a post is created/updated/deleted: lists are refetched when next shown.
export function invalidatePostLists() {
  queryCache.invalidate(postKeys.list);
  queryCache.invalidate(postKeys.mine);
  queryCache.invalidate(interactionKeys.reposts);
}
