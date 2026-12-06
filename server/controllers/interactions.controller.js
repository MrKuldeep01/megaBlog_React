import { interactionsService } from "../services/index.js";
import { parsePageQuery } from "../utils/pagination.js";
import { setPrivateCache } from "../utils/cacheControl.js";

// Builds PUT/DELETE handlers for a reaction: (kind, on, response keys).
// Reactions without a public counter (bookmark) reply with the flag only.
const reaction = (kind, on, [flagKey, countKey]) =>
  async function toggleReaction(req, res) {
    const { active, count } = await interactionsService.toggle(kind, req.params.slug, req.userId, on);
    res.json(countKey ? { [flagKey]: active, [countKey]: count } : { [flagKey]: active });
  };

const LIKE_KEYS = ["liked", "likesCount"];
const REPOST_KEYS = ["reposted", "repostsCount"];
const BOOKMARK_KEYS = ["bookmarked"];

// PUT|DELETE /posts/:slug/like -> { liked, likesCount }
export const like = reaction("like", true, LIKE_KEYS);
export const unlike = reaction("like", false, LIKE_KEYS);

// PUT|DELETE /posts/:slug/repost -> { reposted, repostsCount }
export const repost = reaction("repost", true, REPOST_KEYS);
export const unrepost = reaction("repost", false, REPOST_KEYS);

// PUT|DELETE /posts/:slug/bookmark -> { bookmarked }
export const bookmark = reaction("bookmark", true, BOOKMARK_KEYS);
export const unbookmark = reaction("bookmark", false, BOOKMARK_KEYS);

// GET /bookmarks?limit=&cursor= -> { posts (summaries), nextCursor }
export async function listBookmarks(req, res) {
  const result = await interactionsService.listBookmarks(req.userId, parsePageQuery(req.query));
  setPrivateCache(res);
  res.json(result);
}

// GET /posts/:slug/comments?limit=&cursor= -> { comments, nextCursor }
export async function listComments(req, res) {
  const result = await interactionsService.listComments(req.params.slug, req.userId, parsePageQuery(req.query));
  setPrivateCache(res);
  res.json(result);
}

// POST /posts/:slug/comments { text } -> 201 { comment, commentsCount }
export async function addComment(req, res) {
  const result = await interactionsService.addComment(req.params.slug, req.userId, req.body?.text);
  res.status(201).json(result);
}

// DELETE /posts/:slug/comments/:commentId -> { commentsCount }
export async function deleteComment(req, res) {
  const { slug, commentId } = req.params;
  res.json(await interactionsService.deleteComment(slug, commentId, req.userId));
}

// GET /users/:id/reposts?limit=&cursor= -> { posts (summaries), nextCursor }
export async function listUserReposts(req, res) {
  const result = await interactionsService.listUserReposts(req.params.id, req.userId, parsePageQuery(req.query));
  setPrivateCache(res);
  res.json(result);
}
