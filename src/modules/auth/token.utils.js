import jwt from "jsonwebtoken";

const tokenLifetime = "2h";

export const createAccessToken = (userId) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {},
        secret,
        {
            algorithm: "HS256",
            subject: String(userId),
            expiresIn: tokenLifetime
        }
    );
};
