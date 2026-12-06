import { queryCache } from "../cache";
import { postKeys } from "./posts.queries";
import { interactionKeys } from "./interactions.queries";

export { postKeys, postQueries, invalidatePostLists } from "./posts.queries";
export { authKeys, authQueries } from "./auth.queries";
export { userKeys, userQueries, invalidateUserProfile } from "./users.queries";
export { interactionKeys, interactionQueries } from "./interactions.queries";
export { updateCachedPost } from "./postCache";

// Writes data under a query definition's key with that query's persist policy.
export function setQueryData(query, data) {
  return queryCache.set(query.key, data, { persist: query.persist });
}

// Everything that belongs to the signed-in user: "user:*" keys plus single
// posts (may be private). Called on login/logout via useSession().
// Comments are user-scoped too (viewer-specific `canDelete`).
export const USER_SCOPED_PATTERNS = ["user:", postKeys.details, interactionKeys.comments];

// Public lists that embed viewer state (likedByMe/repostedByMe): kept on
// screen but refetched for the new viewer.
export const VIEWER_STATE_PATTERNS = [postKeys.list, "users:"];

export function clearUserCache() {
  USER_SCOPED_PATTERNS.forEach((pattern) => queryCache.remove(pattern));
  VIEWER_STATE_PATTERNS.forEach((pattern) => queryCache.invalidate(pattern));
}
