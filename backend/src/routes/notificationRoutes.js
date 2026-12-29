import { Router } from "express";
import { listNotifications, markAsRead } from "../controllers/notificationController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, listNotifications);
router.patch("/:id/read", authenticate, markAsRead);

export default router;
