import { Router } from "express";
import * as blogService from "./blog.service.js";
import * as interactionService from "./interaction.service.js";
import { authenticateToken, optionalAuthenticateToken } from "../auth/auth.middleware.js";
import {
    validateBlogId,
    validateCommentId,
    validateCreateBlog,
    validateCreateComment,
    validatePagination,
    validateUpdateBlog,
    validateUpdateComment
} from "./blog.validation.js";

const router = Router();

router.post("/create", authenticateToken, validateCreateBlog, blogService.create);
router.get("/search", optionalAuthenticateToken, validatePagination, blogService.searchBlog);
router.get("/list", optionalAuthenticateToken, validatePagination, blogService.list);
router.get("/feed", authenticateToken, validatePagination, blogService.feed);
router.post("/:id/like", authenticateToken, validateBlogId, interactionService.likeBlog);
router.delete("/:id/like", authenticateToken, validateBlogId, interactionService.unlikeBlog);
router.get("/:id/likes", validateBlogId, validatePagination, interactionService.listLikes);
router.get("/:id/comments", validateBlogId, validatePagination, interactionService.listComments);
router.post("/:id/comments", authenticateToken, validateBlogId, validateCreateComment, interactionService.createComment);
router.patch("/comments/:commentId", authenticateToken, validateCommentId, validateUpdateComment, interactionService.updateComment);
router.delete("/comments/:commentId", authenticateToken, validateCommentId, interactionService.deleteComment);
router.get("/:id", optionalAuthenticateToken, validateBlogId, blogService.getById);
router.patch("/:id", authenticateToken, validateBlogId, validateUpdateBlog, blogService.update);
router.delete("/:id", authenticateToken, validateBlogId, blogService.deleteBlog);

export default router;
