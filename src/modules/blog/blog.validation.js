const sendValidationError = (res, errors) =>
    res.status(400).json({ message: "Validation failed", errors });

export const validatePagination = (req, res, next) => {
    const errors = [];
    const parsePositiveInteger = (value, field, defaultValue, maxValue = Number.MAX_SAFE_INTEGER) => {
        if (value === undefined) return defaultValue;
        if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
            errors.push(`${field} must be a positive integer`);
            return defaultValue;
        }
        const parsed = Number(value);
        if (!Number.isSafeInteger(parsed) || parsed > maxValue) {
            errors.push(`${field} must be at most ${maxValue}`);
            return defaultValue;
        }
        return parsed;
    };

    const page = parsePositiveInteger(req.query.page, "page", 1);
    const limit = parsePositiveInteger(req.query.limit, "limit", 10, 100);
    const offset = (page - 1) * limit;
    if (!Number.isSafeInteger(offset)) errors.push("page is too large");
    if (errors.length) return sendValidationError(res, errors);

    req.pagination = { page, limit, offset };
    return next();
};

const isValidBlogId = (value) => {
    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return false;
    return Number.isSafeInteger(Number(value));
};

export const validateBlogId = (req, res, next) => {
    if (!isValidBlogId(req.params.id)) {
        return sendValidationError(res, ["Blog id must be a positive integer"]);
    }
    return next();
};

export const validateCommentId = (req, res, next) => {
    if (!isValidBlogId(req.params.commentId)) {
        return sendValidationError(res, ["Comment id must be a positive integer"]);
    }
    return next();
};

const validateCommentBody = (req, res, { partial = false } = {}) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }
    const errors = [];
    for (const field of Object.keys(body)) {
        if (field !== "content") errors.push(`${field} is not allowed`);
    }
    if (!Object.hasOwn(body, "content")) {
        if (!partial) errors.push("content is required");
        else errors.push("Provide content to update");
    } else if (typeof body.content !== "string" || !body.content.trim()) {
        errors.push("content must be a non-empty string");
    } else if ([...body.content.trim()].length > 2000) {
        errors.push("content must be at most 2000 characters");
    }
    if (errors.length) return sendValidationError(res, errors);
    req.body.content = body.content.trim();
    return null;
};

export const validateCreateComment = (req, res, next) => {
    const error = validateCommentBody(req, res);
    if (error) return error;
    return next();
};

export const validateUpdateComment = (req, res, next) => {
    const error = validateCommentBody(req, res, { partial: true });
    if (error) return error;
    return next();
};

export const validateCreateBlog = (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }

    const errors = [];
    const allowedFields = new Set(["title", "content"]);
    for (const field of Object.keys(body)) {
        if (!allowedFields.has(field)) errors.push(`${field} is not allowed`);
    }

    if (typeof body.title !== "string" || !body.title.trim()) {
        errors.push("title is required");
    } else if ([...body.title.trim()].length > 1000) {
        errors.push("title must be at most 1000 characters");
    }

    if (typeof body.content !== "string" || !body.content.trim()) {
        errors.push("content is required");
    } else if ([...body.content].length > 6000) {
        errors.push("content must be at most 6000 characters");
    }

    if (errors.length) return sendValidationError(res, errors);

    req.body.title = body.title.trim();
    return next();
};

export const validateUpdateBlog = (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }

    const errors = [];
    const allowedFields = new Set(["title", "content"]);
    const fields = Object.keys(body);
    for (const field of fields) {
        if (!allowedFields.has(field)) errors.push(`${field} is not allowed`);
    }
    if (!fields.some((field) => allowedFields.has(field))) {
        errors.push("Provide at least one field to update: title or content");
    }

    if (Object.hasOwn(body, "title")) {
        if (typeof body.title !== "string" || !body.title.trim()) {
            errors.push("title must be a non-empty string");
        } else if ([...body.title.trim()].length > 1000) {
            errors.push("title must be at most 1000 characters");
        }
    }

    if (Object.hasOwn(body, "content")) {
        if (typeof body.content !== "string" || !body.content.trim()) {
            errors.push("content must be a non-empty string");
        } else if ([...body.content].length > 6000) {
            errors.push("content must be at most 6000 characters");
        }
    }

    if (errors.length) return sendValidationError(res, errors);

    if (Object.hasOwn(body, "title")) req.body.title = body.title.trim();
    return next();
};
