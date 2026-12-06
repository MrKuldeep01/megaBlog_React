import { request } from "./client";

// Form values -> multipart body; the optional featured image travels with the post.
function toFormData({ title, slug, content, status, image }) {
  const form = new FormData();
  form.append("title", title);
  form.append("slug", slug);
  form.append("content", content ?? "");
  form.append("status", status);
  if (image?.[0]) form.append("image", image[0]);
  return form;
}

const postPath = (slug) => `/posts/${encodeURIComponent(slug)}`;

// Owns post calls only (SRP): describes endpoints, nothing else. Errors
// propagate as ApiError; caching lives in src/api/queries + hooks/useQuery.
export class PostsService {
  async createPost(data) {
    const { post } = await request("/posts", { method: "POST", body: toFormData(data) });
    return post;
  }

  async updatePost(slug, data) {
    const { post } = await request(postPath(slug), { method: "PUT", body: toFormData(data) });
    return post;
  }

  async deletePost(slug) {
    await request(postPath(slug), { method: "DELETE" });
    return true;
  }

  async getPost(slug, { signal } = {}) {
    const { post } = await request(postPath(slug), { signal });
    return post;
  }

  // Public (active) posts, newest first: { posts, nextCursor }. Posts are
  // summaries (no `content`, has `excerpt`).
  listPosts({ cursor, limit, signal } = {}) {
    return request("/posts", { params: { cursor, limit }, signal });
  }

  // The logged-in user's posts, public and private: { posts, nextCursor, total }.
  listMyPosts({ cursor, limit, signal } = {}) {
    return request("/posts/mine", { params: { cursor, limit }, signal });
  }
}

const postsService = new PostsService();
export default postsService;
