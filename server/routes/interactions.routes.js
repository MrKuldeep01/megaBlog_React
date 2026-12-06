import { Router } from "express";
import * as interactions from "../controllers/interactions.controller.js";
import { requireAuth } from "../middleware/auth.js";

// Mounted at /api root (alongside /posts and /users) so it never collides
// with those routers: Express tries each mounted router in order.
const router = Router();

router.put("/posts/:slug/like", requireAuth, interactions.like);
router.delete("/posts/:slug/like", requireAuth, interactions.unlike);
router.put("/posts/:slug/repost", requireAuth, interactions.repost);
router.delete("/posts/:slug/repost", requireAuth, interactions.unrepost);
router.put("/posts/:slug/bookmark", requireAuth, interactions.bookmark);
router.delete("/posts/:slug/bookmark", requireAuth, interactions.unbookmark);
router.get("/bookmarks", requireAuth, interactions.listBookmarks);

router.get("/posts/:slug/comments", interactions.listComments);
router.post("/posts/:slug/comments", requireAuth, interactions.addComment);
router.delete("/posts/:slug/comments/:commentId", requireAuth, interactions.deleteComment);

router.get("/users/:id/reposts", interactions.listUserReposts);

export default router;
