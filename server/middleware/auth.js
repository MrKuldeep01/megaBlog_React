import { authService } from "../services/index.js";
import HttpError from "../utils/httpError.js";

export const AUTH_COOKIE = "token";

// Sets req.userId when a valid auth cookie is present; never blocks.
export function attachUser(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  req.userId = token ? authService.verifyToken(token) : null;
  next();
}

// Blocks the request unless attachUser found a logged-in user.
export function requireAuth(req, _res, next) {
  if (!req.userId) return next(new HttpError(401, "Please log in"));
  next();
}
