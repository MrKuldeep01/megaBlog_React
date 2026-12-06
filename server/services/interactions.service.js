import mongoose from "mongoose";
import { Post, POST_STATUS, Like, Repost, Bookmark, Comment, COMMENT_LIMITS } from "../models/index.js";
import postsService from "./posts.service.js";
import HttpError from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";
import { AUTHOR_POPULATE, authorIdOf } from "../utils/author.js";

// One-per-user reactions: which collection and which Post counter they drive
// (bookmarks are private, so they have no public counter).
const REACTIONS = {
  like: { Model: Like, counter: "likesCount" },
  repost: { Model: Repost, counter: "repostsCount" },
  bookmark: { Model: Bookmark, counter: null },
};

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

async function readCounter(postId, counter) {
  const post = await Post.findById(postId).select(counter).lean();
  return post?.[counter] ?? 0;
}

// Atomic $inc; a decrement only applies while the counter is > 0, so it can
// never go negative. Returns the counter's value after the update.
async function bumpCounter(postId, counter, delta) {
  const filter = delta < 0 ? { _id: postId, [counter]: { $gt: 0 } } : { _id: postId };
  const updated = await Post.findOneAndUpdate(filter, { $inc: { [counter]: delta } }, { returnDocument: "after" })
    .select(counter)
    .lean();
  return updated ? updated[counter] : readCounter(postId, counter);
}

// Inserts the reaction unless it already exists. The unique { post, user }
// index makes concurrent duplicates fail with 11000 -> "not created".
async function createOnce(Model, doc) {
  try {
    await Model.create(doc);
    return true;
  } catch (error) {
    if (error?.code === 11000) return false;
    throw error;
  }
}

// Post ids (as strings) among postIds that userId reacted to — one query.
async function reactedPostIds(Model, userId, postIds) {
  const ids = await Model.distinct("post", { user: userId, post: { $in: postIds } });
  return new Set(ids.map(String));
}

function parseCommentText(text) {
  const value = typeof text === "string" ? text.trim() : "";
  if (!value) throw new HttpError(400, "Comment can't be empty");
  if (value.length > COMMENT_LIMITS.TEXT_MAX) {
    throw new HttpError(400, `Comment must be ${COMMENT_LIMITS.TEXT_MAX} characters or fewer`);
  }
  return value;
}

// The comment's author and the post's author may delete a comment.
const canDeleteComment = (commentAuthorId, viewerId, postAuthorId) =>
  Boolean(viewerId) && (viewerId === commentAuthorId || viewerId === postAuthorId);

// Likes, reposts, bookmarks, comments and per-viewer state (SRP). Visibility rules come
// from postsService; counters on Post change only when a doc really changed.
class InteractionsService {
  // kind: "like" | "repost" | "bookmark"; on: true = add, false = remove.
  // Idempotent. -> { active, count } (count is null for bookmarks)
  async toggle(kind, slug, userId, on) {
    const { Model, counter } = REACTIONS[kind];
    const post = await this.#getInteractive(slug, userId);
    const doc = { post: post._id, user: userId };
    const changed = on ? await createOnce(Model, doc) : (await Model.deleteOne(doc)).deletedCount > 0;
    if (!counter) return { active: on, count: null };
    const count = changed ? await bumpCounter(post._id, counter, on ? 1 : -1) : await readCounter(post._id, counter);
    return { active: on, count };
  }

  // Adds likedByMe / repostedByMe / bookmarkedByMe to already-shaped posts
  // ({ id, ... }). One $in query per collection for the whole page; guests get false.
  async withViewerState(posts, viewerId) {
    if (!viewerId || !posts.length) {
      return posts.map((post) => ({ ...post, likedByMe: false, repostedByMe: false, bookmarkedByMe: false }));
    }
    const ids = posts.map((post) => post.id);
    const [liked, reposted, bookmarked] = await Promise.all(
      [Like, Repost, Bookmark].map((Model) => reactedPostIds(Model, viewerId, ids))
    );
    return posts.map((post) => ({
      ...post,
      likedByMe: liked.has(post.id),
      repostedByMe: reposted.has(post.id),
      bookmarkedByMe: bookmarked.has(post.id),
    }));
  }

  // -> { comments, nextCursor }, newest first.
  async listComments(slug, viewerId, page) {
    const post = await postsService.getVisibleRef(slug, viewerId);
    const postAuthorId = authorIdOf(post);
    const { items, nextCursor } = await paginate(Comment, { post: post._id }, { ...page, populate: AUTHOR_POPULATE });
    const comments = items.map((comment) =>
      comment.toPublic(canDeleteComment(authorIdOf(comment), viewerId, postAuthorId))
    );
    return { comments, nextCursor };
  }

  // -> { comment, commentsCount }
  async addComment(slug, userId, rawText) {
    const text = parseCommentText(rawText);
    const post = await this.#getInteractive(slug, userId);
    const comment = await Comment.create({ post: post._id, author: userId, text });
    const [commentsCount] = await Promise.all([
      bumpCounter(post._id, "commentsCount", 1),
      comment.populate(AUTHOR_POPULATE),
    ]);
    return { comment: comment.toPublic(true), commentsCount };
  }

  // -> { commentsCount }. Works on a post made private later (author only).
  async deleteComment(slug, commentId, userId) {
    const post = await postsService.getVisibleRef(slug, userId);
    const comment = isObjectId(commentId)
      ? await Comment.findOne({ _id: commentId, post: post._id }).select("author").lean()
      : null;
    if (!comment) throw new HttpError(404, "Comment not found");
    if (!canDeleteComment(authorIdOf(comment), userId, authorIdOf(post))) {
      throw new HttpError(403, "You can only delete your own comments or comments on your posts");
    }
    const { deletedCount } = await Comment.deleteOne({ _id: comment._id });
    const commentsCount = deletedCount
      ? await bumpCounter(post._id, "commentsCount", -1)
      : await readCounter(post._id, "commentsCount");
    return { commentsCount };
  }

  // Active posts reposted by userId, newest repost first -> { posts, nextCursor }.
  async listUserReposts(userId, viewerId, page) {
    if (!isObjectId(userId)) throw new HttpError(404, "User not found");
    return this.#listReactedPosts(Repost, userId, viewerId, page);
  }

  // The signed-in user's bookmarks, newest first -> { posts, nextCursor }.
  async listBookmarks(userId, page) {
    return this.#listReactedPosts(Bookmark, userId, userId, page);
  }

  // Active posts a user reacted to (Model = Repost | Bookmark), newest reaction
  // first, as summaries with viewer state. A page can hold fewer items than
  // `limit` when some of those posts went private or were deleted.
  async #listReactedPosts(Model, userId, viewerId, page) {
    const { items, nextCursor } = await paginate(Model, { user: userId }, { ...page, select: "post createdAt" });
    const posts = await Post.find({ _id: { $in: items.map((item) => item.post) }, status: POST_STATUS.ACTIVE })
      .select("-content")
      .populate(AUTHOR_POPULATE);
    const byId = new Map(posts.map((post) => [post.id, post]));
    const ordered = items
      .map((item) => byId.get(String(item.post)))
      .filter(Boolean)
      .map((post) => post.toSummary());
    return { posts: await this.withViewerState(ordered, viewerId), nextCursor };
  }

  // Visible to the viewer (404 otherwise) and public: private posts take no
  // new likes, reposts or comments, even from their author.
  async #getInteractive(slug, userId) {
    const post = await postsService.getVisibleRef(slug, userId);
    if (post.status !== POST_STATUS.ACTIVE) {
      throw new HttpError(403, "Only public posts can be liked, reposted, saved or commented on");
    }
    return post;
  }
}

export default new InteractionsService();
