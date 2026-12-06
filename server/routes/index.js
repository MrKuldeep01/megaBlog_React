import { Router } from "express";
import authRoutes from "./auth.routes.js";
import postsRoutes from "./posts.routes.js";
import usersRoutes from "./users.routes.js";
import interactionsRoutes from "./interactions.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/auth", authRoutes);
router.use("/posts", postsRoutes);
router.use("/users", usersRoutes);
router.use(interactionsRoutes); // /posts/:slug/{like,repost,comments}, /users/:id/reposts

export default router;
