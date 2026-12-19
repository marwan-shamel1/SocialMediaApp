export const validateNotificationId = (req, res, next) => {
    const { id } = req.params;
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
        return res.status(400).json({
            message: "Validation failed",
            errors: ["Notification id must be a positive integer"]
        });
    }
    return next();
};
