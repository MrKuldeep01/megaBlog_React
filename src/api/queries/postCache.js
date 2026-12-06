import { queryCache } from "../cache";
import { postKeys } from "./posts.queries";
import { interactionKeys } from "./interactions.queries";

// Every cache entry that can hold a copy of a post: single posts
// ({ id, ... }) and lists ({ posts: [...] }) — the public feed, "my posts",
// per-user lists under "users:" (users:posts:<id>, users:reposts:<id>) and
// the viewer's saved posts.
const POST_CONTAINER_PATTERNS = [postKeys.details, postKeys.list, postKeys.mine, "users:", interactionKeys.bookmarks];

function patchEntry(data, postId, updater) {
  if (!data) return data;
  if (Array.isArray(data.posts)) {
    let changed = false;
    const posts = data.posts.map((post) => {
      if (post.id !== postId) return post;
      changed = true;
      return updater(post);
    });
    return changed ? { ...data, posts } : data;
  }
  return data.id === postId ? updater(data) : data;
}

/**
 * Applies updater(post) -> post to every cached copy of a post (detail + lists),
 * so all mounted views re-render at once. Entries without the post are left
 * untouched (no re-render, no persistence churn). Returns how many changed.
 * Updaters should be relative (e.g. count + 1), so they compose with
 * concurrent updates and can be undone with the inverse updater.
 */
export function updateCachedPost(postId, updater) {
  let changed = 0;
  POST_CONTAINER_PATTERNS.forEach((pattern) => {
    queryCache.keys(pattern).forEach((key) => {
      const data = queryCache.getData(key);
      const next = patchEntry(data, postId, updater);
      if (next !== data) {
        queryCache.set(key, next, { keepFreshness: true });
        changed += 1;
      }
    });
  });
  return changed;
}
