import mongoose from "mongoose";

// Shared shape for one-per-user reactions on a post (Like, Repost, Bookmark).
// The unique { post, user } index is what makes toggles idempotent and
// race-safe; { user, createdAt } serves "this user's reactions, newest first".
export function createReactionSchema() {
  const schema = new mongoose.Schema(
    {
      post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    },
    { timestamps: { createdAt: true, updatedAt: false } }
  );
  schema.index({ post: 1, user: 1 }, { unique: true });
  schema.index({ user: 1, createdAt: -1 });
  return schema;
}
