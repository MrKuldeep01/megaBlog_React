import { request } from "./client";

// Owns account/session calls only (SRP). The session lives in an httpOnly cookie.
// Errors propagate (ApiError); caching and state live in the hooks/query layer.
export class AuthService {
  // auth: false — a 401 here means bad credentials, not an expired session.
  async createAccount({ name, email, password }) {
    const { user } = await request("/auth/signup", { method: "POST", body: { name, email, password }, auth: false });
    return user;
  }

  async login({ email, password }) {
    const { user } = await request("/auth/login", { method: "POST", body: { email, password }, auth: false });
    return user;
  }

  // The logged-in user, or null for guests.
  async getCurrentUser({ signal } = {}) {
    const { user } = await request("/auth/me", { signal });
    return user;
  }

  async logout() {
    await request("/auth/logout", { method: "POST" });
    return true;
  }
}

const authService = new AuthService();
export default authService;
