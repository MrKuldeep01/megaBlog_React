import { Router } from "express";
import * as posts from "../controllers/posts.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const router = Router();

router.get("/", posts.listActive);
router.get("/mine", requireAuth, posts.listMine);
router.get("/:slug", posts.getOne);
router.post("/", requireAuth, uploadImage, posts.create);
router.put("/:slug", requireAuth, uploadImage, posts.update);
router.delete("/:slug", requireAuth, posts.remove);

export default router;
