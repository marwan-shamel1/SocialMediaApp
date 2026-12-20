import { Router } from "express";
import * as userService from "./user.service.js";
import * as followService from "./follow.service.js";
import * as blogService from "../blog/blog.service.js";
import { authenticateToken, optionalAuthenticateToken } from "../auth/auth.middleware.js";
import { validateNotSelfFollow, validateUserId, validateUserSearch, validateUserUpdate } from "./user.validation.js";
import { validatePagination } from "../blog/blog.validation.js";
import { uploadAvatarImage, uploadCoverImage } from "./profile-image.upload.js";

const router = Router();

router.get("/search", validateUserSearch, validatePagination, userService.searchUsers);
router.post("/:id/follow", authenticateToken, validateUserId, validateNotSelfFollow, followService.followUser);
router.delete("/:id/follow", authenticateToken, validateUserId, validateNotSelfFollow, followService.unfollowUser);
router.get("/:id/followers", validateUserId, validatePagination, followService.listFollowers);
router.get("/:id/following", validateUserId, validatePagination, followService.listFollowing);
router.get("/:id/profile", optionalAuthenticateToken, validateUserId, userService.profile);
router.get("/me/blogs", authenticateToken, validatePagination, blogService.listMyBlogs);
router.put("/me/avatar", authenticateToken, uploadAvatarImage, userService.updateAvatar);
router.put("/me/cover", authenticateToken, uploadCoverImage, userService.updateCover);
router.get("/:id/blogs", optionalAuthenticateToken, validateUserId, validatePagination, blogService.listByUser);
router.patch("/:id", authenticateToken, validateUserId, validateUserUpdate, userService.update);
router.delete("/:id", authenticateToken, validateUserId, userService.deleteUser);

export default router;
