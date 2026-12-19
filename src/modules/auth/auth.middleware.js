import jwt from "jsonwebtoken";
import { HttpError } from "../../http-error.js";

function authenticate(req, res, next, { optional }) {
    const authorization = req.get("authorization");
    if (!authorization) {
        if (optional) return next();
        return res.status(401).json({ message: "Authentication token is required" });
    }

    const [scheme, token, ...extraParts] = authorization.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== "bearer" || !token || extraParts.length > 0) {
        return res.status(401).json({ message: "Invalid authentication token" });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) return next(new HttpError(500, "Authentication is not configured"));

    try {
        const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
        const userId = Number(payload.sub);
        if (!Number.isSafeInteger(userId) || userId <= 0) {
            return res.status(401).json({ message: "Invalid authentication token" });
        }
        req.user = { id: userId };
        return next();
    } catch {
        return res.status(401).json({ message: "Invalid or expired authentication token" });
    }
}

export const authenticateToken = (req, res, next) => authenticate(req, res, next, { optional: false });
export const optionalAuthenticateToken = (req, res, next) => authenticate(req, res, next, { optional: true });
