import { request } from "./client";

const postPath = (slug) => `/posts/${encodeURIComponent(slug)}`;

// Likes, reposts, bookmarks and comments (SRP): describes endpoints only. Optimistic
// cache updates live in hooks/usePostReaction + hooks/useComments.
export class InteractionsService {
  // -> { liked, likesCount }
  like(slug) {
    return request(`${postPath(slug)}/like`, { method: "PUT" });
  }

  unlike(slug) {
    return request(`${postPath(slug)}/like`, { method: "DELETE" });
  }

  // -> { reposted, repostsCount }
  repost(slug) {
    return request(`${postPath(slug)}/repost`, { method: "PUT" });
  }

  unrepost(slug) {
    return request(`${postPath(slug)}/repost`, { method: "DELETE" });
  }

  // -> { bookmarked } (private, no count)
  bookmark(slug) {
    return request(`${postPath(slug)}/bookmark`, { method: "PUT" });
  }

  unbookmark(slug) {
    return request(`${postPath(slug)}/bookmark`, { method: "DELETE" });
  }

  // The signed-in user's saved posts, newest first -> { posts, nextCursor }
  listBookmarks({ cursor, limit, signal } = {}) {
    return request("/bookmarks", { params: { cursor, limit }, signal });
  }

  // Newest first -> { comments: [{ id, text, author, createdAt, canDelete }], nextCursor }
  listComments(slug, { cursor, limit, signal } = {}) {
    return request(`${postPath(slug)}/comments`, { params: { cursor, limit }, signal });
  }

  // -> { comment, commentsCount }
  addComment(slug, text) {
    return request(`${postPath(slug)}/comments`, { method: "POST", body: { text } });
  }

  // -> { commentsCount }
  deleteComment(slug, commentId) {
    return request(`${postPath(slug)}/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
  }

  // Active posts a user reposted, newest repost first -> { posts, nextCursor }
  listUserReposts(userId, { cursor, limit, signal } = {}) {
    return request(`/users/${encodeURIComponent(userId)}/reposts`, { params: { cursor, limit }, signal });
  }
}

const interactionsService = new InteractionsService();
export default interactionsService;
