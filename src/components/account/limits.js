// Mirrors the server rules (server/models/user.model.js, server/middleware/upload.js).
export const PROFILE_LIMITS = {
  NAME_MAX: 60,
  BIO_MAX: 160,
  AVATAR_MAX_BYTES: 4 * 1024 * 1024,
};
