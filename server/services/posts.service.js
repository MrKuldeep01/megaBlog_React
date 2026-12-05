import { Post, POST_STATUS } from "../models/index.js";
import storageService from "./storage.service.js";
import HttpError from "../utils/httpError.js";

// Owns post CRUD + ownership rules (SRP). Image files go through storageService.
class PostsService {
  listActive() {
    return Post.find({ status: POST_STATUS.ACTIVE }).sort({ createdAt: -1 });
  }

  listByAuthor(authorId) {
    return Post.find({ author: authorId }).sort({ createdAt: -1 });
  }

  // Private posts are visible only to their author.
  async getBySlug(slug, viewerId) {
    const post = await Post.findOne({ slug });
    if (!post || (post.status !== POST_STATUS.ACTIVE && String(post.author) !== viewerId)) {
      throw new HttpError(404, "Post not found");
    }
    return post;
  }

  async create({ title, slug, content, status }, file, authorId) {
    if (!title || !slug) throw new HttpError(400, "Title and slug are required");
    await this.#assertSlugFree(slug);
    const image = file ? await storageService.uploadFile(file) : undefined;
    return Post.create({ title, slug, content, status, author: authorId, image });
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
    return post;
  }

  async remove(slug, userId) {
    const post = await this.#getOwned(slug, userId);
    await post.deleteOne();
    await storageService.deleteFile(post.image?.publicId);
  }

  async #getOwned(slug, userId) {
    const post = await Post.findOne({ slug });
    if (!post) throw new HttpError(404, "Post not found");
    if (String(post.author) !== userId) throw new HttpError(403, "You can only change your own posts");
    return post;
  }

  async #assertSlugFree(slug) {
    if (await Post.exists({ slug })) throw new HttpError(409, "This slug is already taken — pick another");
  }
}

export default new PostsService();
