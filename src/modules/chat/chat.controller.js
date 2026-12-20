import { Router } from "express";
import { authenticateToken } from "../auth/auth.middleware.js";
import * as chatService from "./chat.service.js";
import { validateChatUserId, validateMessageHistoryQuery } from "./chat.validation.js";

const router = Router();

router.use(authenticateToken);
router.get("/conversations", chatService.listConversations);
router.get("/:userId/messages", validateChatUserId, validateMessageHistoryQuery, chatService.listMessages);

export default router;
