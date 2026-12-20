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
    } else if (error.name === "MulterError") {
        if (error.code === "LIMIT_FILE_SIZE") {
            statusCode = 413;
            message = "Uploaded image exceeds the allowed size limit";
        } else {
            statusCode = 400;
            message = error.code === "LIMIT_UNEXPECTED_FILE"
                ? "Only one file in the image field is accepted"
                : "Invalid multipart image upload";
        }
    }

    if (statusCode < 400 || statusCode > 599) statusCode = 500;
    if (statusCode >= 500) {
        console.error("Unhandled request error:", error);
        message = "Internal server error";
    }

    return res.status(statusCode).json({ message: message || "Request failed" });
}
