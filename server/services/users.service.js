import mongoose from "mongoose";
import { User, Post, POST_STATUS } from "../models/index.js";
import { USER_LIMITS } from "../models/user.model.js";
import storageService from "./storage.service.js";
import HttpError from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";
import { AUTHOR_POPULATE } from "../utils/author.js";

// Same options as the post lists: no HTML body, author populated as { id, name, avatar }.
const POST_LIST_OPTIONS = { select: "-content", populate: AUTHOR_POPULATE };
const publicPostsFilter = (authorId) => ({ author: authorId, status: POST_STATUS.ACTIVE });

// Validates a PATCH body -> only the fields that were sent, trimmed.
function parseProfileUpdate({ name, bio } = {}) {
  const update = {};
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim()) throw new HttpError(400, "Name is required");
    if (name.trim().length > USER_LIMITS.NAME_MAX) {
      throw new HttpError(400, `Name must be ${USER_LIMITS.NAME_MAX} characters or fewer`);
    }
    update.name = name.trim();
  }
  if (bio !== undefined) {
    if (bio !== null && typeof bio !== "string") throw new HttpError(400, "Bio must be text");
    const text = (bio || "").trim();
    if (text.length > USER_LIMITS.BIO_MAX) throw new HttpError(400, `Bio must be ${USER_LIMITS.BIO_MAX} characters or fewer`);
    update.bio = text;
  }
  if (!Object.keys(update).length) throw new HttpError(400, "Nothing to update");
  return update;
}

// Owns user profiles + avatars (SRP). Reads posts read-only; post writes stay in postsService.
class UsersService {
  // Any well-formed-but-unknown or malformed id is a plain 404.
  async getById(id) {
    const user = mongoose.Types.ObjectId.isValid(id) ? await User.findById(id) : null;
    if (!user) throw new HttpError(404, "User not found");
    return user;
  }

  countPublicPosts(userId) {
    return Post.countDocuments(publicPostsFilter(userId));
  }

  // page: { limit, cursor } from parsePageQuery -> { items, nextCursor }
  async listPublicPosts(userId, page) {
    const user = await this.getById(userId);
    return paginate(Post, publicPostsFilter(user._id), { ...page, ...POST_LIST_OPTIONS });
  }

  async updateProfile(userId, body) {
    const user = await this.getById(userId);
    user.set(parseProfileUpdate(body));
    return user.save();
  }

  // Upload first, save, then drop the old image — a failed upload keeps the old avatar.
  async setAvatar(userId, file) {
    if (!file) throw new HttpError(400, "Choose an image to upload");
    const user = await this.getById(userId);
    const oldPublicId = user.avatar?.publicId;
    user.avatar = await storageService.uploadFile(file);
    await user.save();
    await storageService.deleteFile(oldPublicId);
    return user;
  }

  async removeAvatar(userId) {
    const user = await this.getById(userId);
    const oldPublicId = user.avatar?.publicId;
    user.avatar = { url: null, publicId: null };
    await user.save();
    await storageService.deleteFile(oldPublicId);
    return user;
  }
}

export default new UsersService();
