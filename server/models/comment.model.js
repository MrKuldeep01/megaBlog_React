import mongoose from "mongoose";
import { toAuthor } from "../utils/author.js";

export const COMMENT_LIMITS = { TEXT_MAX: 1000 };

// Plain-text comment on a post (rendered as text, never as HTML).
const commentSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: COMMENT_LIMITS.TEXT_MAX },
  },
  { timestamps: true }
);

// A post's comments, newest first (see utils/pagination.js).
commentSchema.index({ post: 1, createdAt: -1, _id: -1 });

// `canDelete` is viewer-specific, so the service decides it.
commentSchema.methods.toPublic = function toPublic(canDelete = false) {
  return { id: this.id, text: this.text, author: toAuthor(this.author), createdAt: this.createdAt, canDelete };
};

export default mongoose.model("Comment", commentSchema);
