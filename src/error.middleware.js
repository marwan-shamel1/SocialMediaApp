import { HttpError } from "./http-error.js";

export function notFoundHandler(req, res, next) {
    next(new HttpError(404, "Route not found"));
}

export function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);

    let statusCode = Number(error.statusCode || error.status) || 500;
    let message = error.message;

    if (error.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Malformed JSON request";
    } else if (error.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";
    }

    if (statusCode < 400 || statusCode > 599) statusCode = 500;
    if (statusCode >= 500) {
        console.error("Unhandled request error:", error);
        message = "Internal server error";
    }

    return res.status(statusCode).json({ message: message || "Request failed" });
}
