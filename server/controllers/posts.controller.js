import { postsService } from "../services/index.js";

const toPublicList = (posts) => posts.map((post) => post.toPublic());

export async function listActive(_req, res) {
  res.json({ posts: toPublicList(await postsService.listActive()) });
}

export async function listMine(req, res) {
  res.json({ posts: toPublicList(await postsService.listByAuthor(req.userId)) });
}

export async function getOne(req, res) {
  const post = await postsService.getBySlug(req.params.slug, req.userId);
  res.json({ post: post.toPublic() });
}

export async function create(req, res) {
  const post = await postsService.create(req.body, req.file, req.userId);
  res.status(201).json({ post: post.toPublic() });
}

export async function update(req, res) {
  const post = await postsService.update(req.params.slug, req.body, req.file, req.userId);
  res.json({ post: post.toPublic() });
}

export async function remove(req, res) {
  await postsService.remove(req.params.slug, req.userId);
  res.json({ success: true });
}
