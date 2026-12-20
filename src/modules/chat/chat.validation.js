const sendValidationError = (res, errors) =>
    res.status(400).json({ message: "Validation failed", errors });

const isPositiveInteger = (value) =>
    typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));

export const validateChatUserId = (req, res, next) => {
    if (!isPositiveInteger(req.params.userId)) {
        return sendValidationError(res, ["User id must be a positive integer"]);
    }
    if (Number(req.params.userId) === Number(req.user.id)) {
        return sendValidationError(res, ["A direct chat must be with another user"]);
    }
    return next();
};

export const validateMessageHistoryQuery = (req, res, next) => {
    const errors = [];
    let limit = 50;
    if (req.query.limit !== undefined) {
        if (typeof req.query.limit !== "string" || !/^[1-9]\d*$/.test(req.query.limit) || Number(req.query.limit) > 100) {
            errors.push("limit must be a positive integer no greater than 100");
        } else {
            limit = Number(req.query.limit);
        }
    }

    let before = null;
    if (req.query.before !== undefined) {
        if (!isPositiveInteger(req.query.before)) errors.push("before must be a positive message id");
        else before = Number(req.query.before);
    }

    if (errors.length) return sendValidationError(res, errors);
    req.chatHistory = { limit, before };
    return next();
};
