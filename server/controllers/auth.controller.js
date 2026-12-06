import { authService } from "../services/index.js";
import { AUTH_COOKIE } from "../middleware/auth.js";
import config from "../config/env.js";
import { setPrivateCache } from "../utils/cacheControl.js";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.isProduction,
  path: "/",
};

function sendSession(res, user, status = 200) {
  res.cookie(AUTH_COOKIE, authService.signToken(user), { ...cookieOptions, maxAge: SEVEN_DAYS_MS });
  res.status(status).json({ user: user.toPublic() });
}

export async function signup(req, res) {
  const user = await authService.createAccount(req.body);
  sendSession(res, user, 201);
}

export async function login(req, res) {
  const user = await authService.login(req.body);
  sendSession(res, user);
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
  res.json({ success: true });
}

export async function me(req, res) {
  const user = req.userId ? await authService.getUserById(req.userId) : null;
  setPrivateCache(res);
  res.json({ user: user ? user.toPublic() : null });
}
