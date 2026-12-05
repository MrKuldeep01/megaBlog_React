import { v2 as cloudinary } from "cloudinary";
import config from "../config/env.js";

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

// Owns image storage only (SRP) — upload/delete on Cloudinary.
class StorageService {
  // file = multer in-memory file. Resolves to { url, publicId }.
  uploadFile(file) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: config.cloudinary.folder, resource_type: "image" },
        (error, result) => (error ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id }))
      );
      stream.end(file.buffer);
    });
  }

  // Best effort — a leftover image must never fail the post operation.
  async deleteFile(publicId) {
    if (!publicId) return false;
    try {
      await cloudinary.uploader.destroy(publicId);
      return true;
    } catch (error) {
      console.log("StorageService.deleteFile failed:", error);
      return false;
    }
  }
}

export default new StorageService();
