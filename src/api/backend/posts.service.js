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

// Owns post calls only (SRP). Image upload/cleanup happens on the server.
export class PostsService {
  // Throws so the form can show the reason (slug taken, image too big, ...).
  async createPost(data) {
    const { post } = await request("/posts", { method: "POST", body: toFormData(data) });
    return post;
  }

  async updatePost(slug, data) {
    const { post } = await request(`/posts/${encodeURIComponent(slug)}`, { method: "PUT", body: toFormData(data) });
    return post;
  }

  async deletePost(slug) {
    try {
      await request(`/posts/${encodeURIComponent(slug)}`, { method: "DELETE" });
      return true;
    } catch (error) {
      console.log("PostsService.deletePost failed:", error);
      return false;
    }
  }

  async getPost(slug) {
    try {
      const { post } = await request(`/posts/${encodeURIComponent(slug)}`);
      return post;
    } catch (error) {
      console.log("PostsService.getPost failed:", error);
      return false;
    }
  }

  // Public (active) posts.
  async listPosts() {
    try {
      const { posts } = await request("/posts");
      return posts;
    } catch (error) {
      console.log("PostsService.listPosts failed:", error);
      return false;
    }
  }

  // The logged-in user's posts, public and private.
  async listMyPosts() {
    try {
      const { posts } = await request("/posts/mine");
      return posts;
    } catch (error) {
      console.log("PostsService.listMyPosts failed:", error);
      return false;
    }
  }
}

const postsService = new PostsService();
export default postsService;
