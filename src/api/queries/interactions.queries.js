import { interactionsService } from "../backend";

// Comments carry viewer-specific `canDelete` (cleared on login/logout, see
// ./index.js). Repost lists sit under "users:" next to users:posts:<id>.
// Bookmarks are the viewer's own, so they live under "user:" (cleared on logout).
export const interactionKeys = {
  comments: "posts:comments:",
  commentsFor: (slug) => `posts:comments:${slug}`,
  reposts: "users:reposts:",
  repostsBy: (userId) => `users:reposts:${userId}`,
  bookmarks: "user:bookmarks",
};

export const interactionQueries = {
  // { comments, nextCursor }: memory only.
  comments: (slug) => ({
    key: interactionKeys.commentsFor(slug),
    fetcher: ({ signal }) => interactionsService.listComments(slug, { signal }),
    staleTime: 30 * 1000,
  }),
  // { posts, nextCursor }: memory only.
  userReposts: (userId) => ({
    key: interactionKeys.repostsBy(userId),
    fetcher: ({ signal }) => interactionsService.listUserReposts(userId, { signal }),
    staleTime: 30 * 1000,
  }),
  // { posts, nextCursor }: memory only (user-scoped).
  bookmarks: () => ({
    key: interactionKeys.bookmarks,
    fetcher: ({ signal }) => interactionsService.listBookmarks({ signal }),
    staleTime: 30 * 1000,
  }),
};
