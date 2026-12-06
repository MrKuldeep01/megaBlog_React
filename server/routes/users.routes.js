import { Router } from "express";
import * as users from "../controllers/users.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const router = Router();

// "me" routes first so "me" is never read as an :id.
router.patch("/me", requireAuth, users.updateMe);
router.put("/me/avatar", requireAuth, uploadImage, users.setAvatar);
router.delete("/me/avatar", requireAuth, users.removeAvatar);
router.get("/:id", users.getProfile);
router.get("/:id/posts", users.listPosts);

export default router;
