import cors from "cors";
import express from "express";
import helmet from "helmet";
import { establishDBConnection, connection } from "./DB/connection.db.js";
import { errorHandler, notFoundHandler } from "./error.middleware.js";
import authController from "./modules/auth/auth.controller.js";
import userController from "./modules/user/user.controller.js";
import blogController from "./modules/blog/blog.controller.js";
import notificationController from "./modules/notification/notification.controller.js";

const getAllowedOrigins = () => (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const createApp = () => {
    const app = express();
    const allowedOrigins = new Set(getAllowedOrigins());

    app.disable("x-powered-by");
    if (process.env.VERCEL || process.env.TRUST_PROXY === "1") {
        app.set("trust proxy", 1);
    }
    app.use(helmet());
    app.use(cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.has(origin)) return callback(null, true);
            const error = new Error("Origin is not allowed by CORS");
            error.statusCode = 403;
            return callback(error);
        },
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Authorization", "Content-Type"],
        maxAge: 600
    }));
    app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "1mb" }));

    app.get("/health", async (req, res) => {
        try {
            await connection.query("SELECT 1");
            return res.status(200).json({ status: "ok", database: "connected" });
        } catch {
            return res.status(503).json({ status: "error", database: "disconnected" });
        }
    });

    app.use("/auth", authController);
    app.use("/user", userController);
    app.use("/blog", blogController);
    app.use("/notification", notificationController);

    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
};

export async function bootstrap() {
    await establishDBConnection();
    const app = createApp();
    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be an integer between 1 and 65535");
    }

    return new Promise((resolve, reject) => {
        const server = app.listen(port, () => {
            console.log(`Server listening on port ${port}`);
            resolve(server);
        });
        server.once("error", reject);
    });
}
