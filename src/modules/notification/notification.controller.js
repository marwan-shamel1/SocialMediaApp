import { Router } from "express";
import { authenticateToken } from "../auth/auth.middleware.js";
import { validatePagination } from "../blog/blog.validation.js";
import * as notificationService from "./notification.service.js";
import { validateNotificationId } from "./notification.validation.js";

const router = Router();

router.use(authenticateToken);
router.get("/list", validatePagination, notificationService.list);
router.get("/unread-count", notificationService.unreadCount);
router.patch("/read-all", notificationService.markAllRead);
router.patch("/:id/read", validateNotificationId, notificationService.markRead);

export default router;
