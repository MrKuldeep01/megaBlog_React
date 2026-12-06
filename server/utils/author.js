import mongoose from "mongoose";

// Populate spec for embedded authors (posts, comments): only what cards need.
export const AUTHOR_POPULATE = { path: "author", select: "name avatar.url" };

// Populated user, lean user or bare ObjectId -> { id, name, avatar }.
export function toAuthor(author) {
  if (!author) return { id: null, name: "Deleted user", avatar: null };
  if (author instanceof mongoose.Types.ObjectId) return { id: String(author), name: null, avatar: null };
  return { id: String(author._id), name: author.name ?? null, avatar: author.avatar?.url || null };
}

// Author id of a post/comment as a string, populated or not (null if missing).
export function authorIdOf(doc) {
  const author = doc?.author;
  return author ? String(author._id ?? author) : null;
}
