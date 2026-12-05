import multer from "multer";
import HttpError from "../utils/httpError.js";

// Vercel caps request bodies at 4.5 MB, so images are capped at 4 MB.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// Single optional "image" field, kept in memory and streamed to Cloudinary.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) =>
    file.mimetype.startsWith("image/") ? cb(null, true) : cb(new HttpError(400, "Only image files are allowed")),
}).single("image");
