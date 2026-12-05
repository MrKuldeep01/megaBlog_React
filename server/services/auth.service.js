import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import config from "../config/env.js";
import HttpError from "../utils/httpError.js";

// Owns accounts, passwords and tokens only (SRP) — no post or file logic here.
class AuthService {
  async createAccount({ name, email, password }) {
    if (!name || !email || !password) throw new HttpError(400, "Name, email and password are required");
    if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters");
    if (await User.exists({ email: email.toLowerCase() })) {
      throw new HttpError(409, "An account with this email already exists");
    }
    const passwordHash = await bcrypt.hash(password, 10);
    return User.create({ name, email, passwordHash });
  }

  async login({ email, password }) {
    if (!email || !password) throw new HttpError(400, "Email and password are required");
    const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, "Invalid email or password");
    }
    return user;
  }

  getUserById(id) {
    return User.findById(id);
  }

  signToken(user) {
    return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  }

  // Returns the user id from a valid token, or null.
  verifyToken(token) {
    try {
      return jwt.verify(token, config.jwtSecret).sub;
    } catch {
      return null;
    }
  }
}

export default new AuthService();
