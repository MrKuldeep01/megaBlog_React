import mongoose from "mongoose";
import { toExcerpt } from "../utils/text.js";
import { toAuthor } from "../utils/author.js";

export const POST_STATUS = { ACTIVE: "active", INACTIVE: "inactive" };

const postSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" },
    // Plain-text preview derived from content on save (old posts are
    // backfilled lazily by postsService). Lets lists skip `content`.
    excerpt: { type: String },
    status: { type: String, enum: Object.values(POST_STATUS), default: POST_STATUS.ACTIVE },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    // Denormalized interaction counters, kept in sync by interactionsService
    // ($inc only when a Like/Repost/Comment is really created or deleted).
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    repostsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// List queries: public feed and "my posts", newest first (see utils/pagination.js).
postSchema.index({ status: 1, createdAt: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1, _id: -1 });

postSchema.pre("save", function setExcerpt() {
  if (this.isModified("content") || this.excerpt == null) this.excerpt = toExcerpt(this.content);
});

// List shape: everything except the (heavy) HTML content. `author` is
// { id, name, avatar } when populated with AUTHOR_POPULATE (utils/author.js).
postSchema.methods.toSummary = function toSummary() {
  return {
    id: this.id,
    slug: this.slug,
    title: this.title,
    excerpt: this.excerpt ?? "",
    status: this.status,
    author: toAuthor(this.author),
    image: this.image?.url || null,
    likesCount: this.likesCount ?? 0,
    commentsCount: this.commentsCount ?? 0,
    repostsCount: this.repostsCount ?? 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

// Full shape for a single post.
postSchema.methods.toPublic = function toPublic() {
  return { ...this.toSummary(), content: this.content };
};

export default mongoose.model("Post", postSchema);
