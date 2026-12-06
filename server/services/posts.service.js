import { Post, POST_STATUS, Like, Repost, Bookmark, Comment } from "../models/index.js";
import storageService from "./storage.service.js";
import HttpError from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";
import { toExcerpt } from "../utils/text.js";
import { AUTHOR_POPULATE, authorIdOf } from "../utils/author.js";

// Lists never load the HTML body.
const LIST_PROJECTION = "-content";
const LIST_OPTIONS = { select: LIST_PROJECTION, populate: AUTHOR_POPULATE };

// Owns post CRUD + ownership rules (SRP). Image files go through storageService.
class PostsService {
  #excerptBackfill = null;

  // page: { limit, cursor } from parsePageQuery -> { items, nextCursor }
  async listActive(page) {
    await this.#ensureExcerpts();
    return paginate(Post, { status: POST_STATUS.ACTIVE }, { ...page, ...LIST_OPTIONS });
  }

  async listByAuthor(authorId, page) {
    await this.#ensureExcerpts();
    return paginate(Post, { author: authorId }, { ...page, ...LIST_OPTIONS });
  }

  countByAuthor(authorId) {
    return Post.countDocuments({ author: authorId });
  }

  // Private posts are visible only to their author.
  async getBySlug(slug, viewerId) {
    return this.#assertVisible(await Post.findOne({ slug }).populate(AUTHOR_POPULATE), viewerId);
  }

  // Same visibility rule, lean and minimal ({ _id, status, author, counters })
  // — for interactions that only need to know the post exists for this viewer.
  async getVisibleRef(slug, viewerId) {
    const post = await Post.findOne({ slug }).select("status author likesCount commentsCount repostsCount").lean();
    return this.#assertVisible(post, viewerId);
  }

  async create({ title, slug, content, status }, file, authorId) {
    if (!title || !slug) throw new HttpError(400, "Title and slug are required");
    await this.#assertSlugFree(slug);
    const image = file ? await storageService.uploadFile(file) : undefined;
    const post = await Post.create({ title, slug, content, status, author: authorId, image });
    return post.populate(AUTHOR_POPULATE);
  }

  async update(slug, { title, slug: newSlug, content, status }, file, userId) {
    const post = await this.#getOwned(slug, userId);
    if (newSlug && newSlug !== post.slug) {
      await this.#assertSlugFree(newSlug);
      post.slug = newSlug;
    }
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (status !== undefined) post.status = status;

    let oldPublicId = null;
    if (file) {
      oldPublicId = post.image?.publicId;
      post.image = await storageService.uploadFile(file);
    }
    await post.save();
    await storageService.deleteFile(oldPublicId);
    return post.populate(AUTHOR_POPULATE);
  }

  async remove(slug, userId) {
    const post = await this.#getOwned(slug, userId);
    await post.deleteOne();
    // Cascade: a deleted post takes its interactions with it.
    await Promise.all([Like, Repost, Bookmark, Comment].map((Model) => Model.deleteMany({ post: post._id })));
    await storageService.deleteFile(post.image?.publicId);
  }

  async #getOwned(slug, userId) {
    const post = await Post.findOne({ slug });
    if (!post) throw new HttpError(404, "Post not found");
    if (authorIdOf(post) !== userId) throw new HttpError(403, "You can only change your own posts");
    return post;
  }

  #assertVisible(post, viewerId) {
    if (!post || (post.status !== POST_STATUS.ACTIVE && authorIdOf(post) !== viewerId)) {
      throw new HttpError(404, "Post not found");
    }
    return post;
  }

  // Posts saved before `excerpt` existed get one, once per warm instance.
  #ensureExcerpts() {
    this.#excerptBackfill ??= (async () => {
      const missing = await Post.find({ excerpt: { $exists: false } }).select("content").lean();
      if (!missing.length) return;
      await Post.bulkWrite(
        missing.map(({ _id, content }) => ({
          updateOne: { filter: { _id }, update: { $set: { excerpt: toExcerpt(content) } } },
        }))
      );
    })().catch((error) => {
      this.#excerptBackfill = null; // retry on the next list call
      console.error("Excerpt backfill failed:", error);
    });
    return this.#excerptBackfill;
  }

  async #assertSlugFree(slug) {
    if (await Post.exists({ slug })) throw new HttpError(409, "This slug is already taken — pick another");
  }
}

export default new PostsService();
