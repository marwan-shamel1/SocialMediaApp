import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import * as authService from "./auth.service.js";
import { validateSignup, validateLogin } from "./auth.validation.js";

const router = Router();
const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Please try again later." }
});

router.post("/signup", authRateLimit, validateSignup, authService.signup);
router.post("/login", authRateLimit, validateLogin, authService.login);

export default router;
