const sendValidationError = (res, errors) =>
    res.status(400).json({ message: "Validation failed", errors });

export const validateUserId = (req, res, next) => {
    const { id } = req.params;
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        return sendValidationError(res, ["User id must be a positive integer"]);
    }
    return next();
};

export const validateNotSelfFollow = (req, res, next) => {
    if (Number(req.params.id) === Number(req.user.id)) {
        return sendValidationError(res, ["You cannot follow yourself"]);
    }
    return next();
};

export const validateUserSearch = (req, res, next) => {
    if (typeof req.query.searchKey !== "string" || !req.query.searchKey.trim()) {
        return sendValidationError(res, ["searchKey is required"]);
    }
    req.searchKey = req.query.searchKey.trim();
    return next();
};

const isRealDateNotInFuture = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split("-").map(Number);
    if (year < 1000 || month < 1 || month > 12) return false;

    const date = new Date(Date.UTC(year, month - 1, day));
    const isRealDate = date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
    if (!isRealDate) return false;

    const today = new Date().toISOString().slice(0, 10);
    return value <= today;
};

export const validateUserUpdate = (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }

    const allowedFields = new Set(["firstName", "DOB"]);
    const errors = [];
    const providedFields = Object.keys(body);

    for (const field of providedFields) {
        if (!allowedFields.has(field)) errors.push(`${field} is not allowed`);
    }

    const hasFirstName = Object.hasOwn(body, "firstName");
    const hasDOB = Object.hasOwn(body, "DOB");
    if (!hasFirstName && !hasDOB) {
        errors.push("Provide at least one field to update: firstName or DOB");
    }

    if (hasFirstName) {
        if (typeof body.firstName !== "string" || !body.firstName.trim()) {
            errors.push("firstName must be a non-empty string");
        } else if ([...body.firstName.trim()].length > 250) {
            errors.push("firstName must be at most 250 characters");
        }
    }

    if (hasDOB && body.DOB !== null && !isRealDateNotInFuture(body.DOB)) {
        errors.push("DOB must be a real date in YYYY-MM-DD format and not in the future, or null to clear it");
    }

    if (errors.length) return sendValidationError(res, errors);

    if (hasFirstName) req.body.firstName = body.firstName.trim();
    return next();
};
