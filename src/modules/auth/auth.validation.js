const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sendValidationError = (res, errors) =>
    res.status(400).json({ message: "Validation failed", errors });

export const validateSignup = (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }

    const { firstName, middleName, lastName, email, password, confirmpassword } = body;
    const errors = [];

    for (const [field, value] of Object.entries({ firstName, middleName, lastName })) {
        if (typeof value !== "string" || value.trim().length === 0) {
            errors.push(`${field} is required`);
        } else if (value.trim().length > 250) {
            errors.push(`${field} must be at most 250 characters`);
        }
    }

    if (typeof email !== "string" || !emailPattern.test(email.trim())) {
        errors.push("A valid email is required");
    } else if (email.trim().length > 200) {
        errors.push("Email must be at most 200 characters");
    }

    if (typeof password !== "string" || password.length < 8) {
        errors.push("Password must be at least 8 characters");
    } else if (Buffer.byteLength(password, "utf8") > 72) {
        errors.push("Password must not exceed 72 bytes when encoded as UTF-8");
    }

    if (typeof confirmpassword !== "string" || confirmpassword.length === 0) {
        errors.push("Confirm password is required");
    } else if (typeof password === "string" && password !== confirmpassword) {
        errors.push("Password and confirm password do not match");
    }

    if (errors.length) return sendValidationError(res, errors);

    req.body.firstName = firstName.trim();
    req.body.middleName = middleName.trim();
    req.body.lastName = lastName.trim();
    req.body.email = email.trim().toLowerCase();
    return next();
};

export const validateLogin = (req, res, next) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return sendValidationError(res, ["Request body must be a JSON object"]);
    }

    const { email, password } = body;
    const errors = [];

    if (typeof email !== "string" || !emailPattern.test(email.trim())) {
        errors.push("A valid email is required");
    } else if (email.trim().length > 200) {
        errors.push("Email must be at most 200 characters");
    }

    if (typeof password !== "string" || password.length === 0) {
        errors.push("Password is required");
    }

    if (errors.length) return sendValidationError(res, errors);
    req.body.email = email.trim().toLowerCase();
    return next();
};
