import { postsService, interactionsService } from "../services/index.js";
import { parsePageQuery } from "../utils/pagination.js";
import { setPrivateCache } from "../utils/cacheControl.js";

// Client shapes + viewer state (likedByMe/repostedByMe, one query per page).
const presentList = (posts, viewerId) =>
  interactionsService.withViewerState(posts.map((post) => post.toSummary()), viewerId);
const presentOne = async (post, viewerId) => (await interactionsService.withViewerState([post.toPublic()], viewerId))[0];

// GET /posts?limit=&cursor= -> { posts (summaries), nextCursor }
export async function listActive(req, res) {
  const { items, nextCursor } = await postsService.listActive(parsePageQuery(req.query));
  setPrivateCache(res);
  res.json({ posts: await presentList(items, req.userId), nextCursor });
}

// GET /posts/mine?limit=&cursor= -> { posts (summaries), nextCursor, total }
export async function listMine(req, res) {
  const [{ items, nextCursor }, total] = await Promise.all([
    postsService.listByAuthor(req.userId, parsePageQuery(req.query)),
    postsService.countByAuthor(req.userId),
  ]);
  setPrivateCache(res);
  res.json({ posts: await presentList(items, req.userId), nextCursor, total });
}

export async function getOne(req, res) {
  const post = await postsService.getBySlug(req.params.slug, req.userId);
  setPrivateCache(res);
  res.json({ post: await presentOne(post, req.userId) });
}

export async function create(req, res) {
  const post = await postsService.create(req.body, req.file, req.userId);
  res.status(201).json({ post: await presentOne(post, req.userId) });
}

export async function update(req, res) {
  const post = await postsService.update(req.params.slug, req.body, req.file, req.userId);
  res.json({ post: await presentOne(post, req.userId) });
}

export async function remove(req, res) {
  await postsService.remove(req.params.slug, req.userId);
  res.json({ success: true });
}
