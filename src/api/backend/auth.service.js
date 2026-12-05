import { request } from "./client";

// Owns account/session calls only (SRP). The session lives in an httpOnly cookie.
export class AuthService {
  async createAccount({ name, email, password }) {
    const { user } = await request("/auth/signup", { method: "POST", body: { name, email, password } });
    return user;
  }

  async login({ email, password }) {
    const { user } = await request("/auth/login", { method: "POST", body: { email, password } });
    return user;
  }

  async getCurrentUser() {
    try {
      const { user } = await request("/auth/me");
      return user;
    } catch (error) {
      console.log("AuthService.getCurrentUser failed:", error);
      return null;
    }
  }

  async logout() {
    await request("/auth/logout", { method: "POST" });
    return true;
  }
}

const authService = new AuthService();
export default authService;
