import { request } from "./client";

const userPath = (id) => `/users/${encodeURIComponent(id)}`;

// Owns user profile calls only (SRP): describes endpoints, nothing else.
// Errors propagate as ApiError; caching lives in src/api/queries.
export class UsersService {
  // Public profile: { user: { id, name, avatar, bio, createdAt }, postCount }.
  getProfile(id, { signal } = {}) {
    return request(userPath(id), { signal });
  }

  // A user's public (active) posts, newest first: { posts, nextCursor }.
  listUserPosts(id, { cursor, limit, signal } = {}) {
    return request(`${userPath(id)}/posts`, { params: { cursor, limit }, signal });
  }

  // { name?, bio? } -> the updated current user.
  async updateProfile({ name, bio }) {
    const { user } = await request("/users/me", { method: "PATCH", body: { name, bio } });
    return user;
  }

  // file: a File/Blob image -> the updated current user.
  async uploadAvatar(file) {
    const form = new FormData();
    form.append("image", file);
    const { user } = await request("/users/me/avatar", { method: "PUT", body: form });
    return user;
  }

  async removeAvatar() {
    const { user } = await request("/users/me/avatar", { method: "DELETE" });
    return user;
  }
}

const usersService = new UsersService();
export default usersService;
