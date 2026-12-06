import { interactionsService, usersService } from "../services/index.js";
import { parsePageQuery } from "../utils/pagination.js";
import { setPrivateCache } from "../utils/cacheControl.js";

// GET /users/:id -> { user (public profile), postCount (public posts) }
export async function getProfile(req, res) {
  const user = await usersService.getById(req.params.id);
  const postCount = await usersService.countPublicPosts(user._id);
  setPrivateCache(res);
  res.json({ user: user.toProfile(), postCount });
}

// GET /users/:id/posts?limit=&cursor= -> { posts (summaries, active only), nextCursor }
export async function listPosts(req, res) {
  const { items, nextCursor } = await usersService.listPublicPosts(req.params.id, parsePageQuery(req.query));
  setPrivateCache(res);
  const posts = await interactionsService.withViewerState(items.map((post) => post.toSummary()), req.userId);
  res.json({ posts, nextCursor });
}

// PATCH /users/me { name?, bio? } -> { user }
export async function updateMe(req, res) {
  const user = await usersService.updateProfile(req.userId, req.body);
  res.json({ user: user.toPublic() });
}

// PUT /users/me/avatar (multipart "image") -> { user }
export async function setAvatar(req, res) {
  const user = await usersService.setAvatar(req.userId, req.file);
  res.json({ user: user.toPublic() });
}

// DELETE /users/me/avatar -> { user }
export async function removeAvatar(req, res) {
  const user = await usersService.removeAvatar(req.userId);
  res.json({ user: user.toPublic() });
}
