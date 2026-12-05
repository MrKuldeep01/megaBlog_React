import { Router } from "express";
import authRoutes from "./auth.routes.js";
import postsRoutes from "./posts.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/auth", authRoutes);
router.use("/posts", postsRoutes);

export default router;
