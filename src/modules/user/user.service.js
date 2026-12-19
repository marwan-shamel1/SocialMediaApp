import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";

export const profile = async (req, res) => {
    const { id } = req.params;
    const sql = `SELECT u_id,
                        CONCAT(u_firstName, ' ', u_lastName, ' ', u_middleName) AS fullName,
                        CONVERT(DATEDIFF(NOW(), u_DOB) / 365.5, SIGNED) AS age,
                        (SELECT COUNT(*) FROM follows WHERE f_following_id = user.u_id) AS followersCount,
                        (SELECT COUNT(*) FROM follows WHERE f_follower_id = user.u_id) AS followingCount
                 FROM user WHERE u_id = ?`;
    const [data] = await connection.execute(sql, [id]);

    if (!data.length) {
        throw new HttpError(404, "User not found");
    }

    if (req.user) {
        const [followingRows] = await connection.execute(
            "SELECT 1 FROM follows WHERE f_follower_id = ? AND f_following_id = ? LIMIT 1",
            [req.user.id, id]
        );
        data[0].isFollowing = followingRows.length > 0;
    }

    return res.status(200).json({ message: "successfully", data });
};

export const searchUsers = async (req, res) => {
    const searchValue = `%${req.searchKey}%`;
    const page = req.pagination.page;
    const limit = req.pagination.limit;
    const offset = req.pagination.offset;
    const countSql = "SELECT COUNT(*) AS totalItems FROM user WHERE u_firstName LIKE ?";
    const [countRows] = await connection.execute(countSql, [searchValue]);
    const totalItems = Number(countRows[0].totalItems);
    const sql = `SELECT u_id, u_firstName, u_middleName, u_lastName
                 FROM user WHERE u_firstName LIKE ? ORDER BY u_id DESC LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [searchValue, limit, offset]);

    return res.status(200).json({
        message: "Users found",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const update = async (req, res) => {
    const { id } = req.params;
    if (String(req.user.id) !== String(id)) {
        throw new HttpError(403, "You can only update your own account");
    }

    const assignments = [];
    const values = [];
    if (Object.hasOwn(req.body, "firstName")) {
        assignments.push("u_firstName = ?");
        values.push(req.body.firstName);
    }
    if (Object.hasOwn(req.body, "DOB")) {
        assignments.push("u_DOB = ?");
        values.push(req.body.DOB);
    }

    if (assignments.length) {
        const sql = `UPDATE user SET ${assignments.join(", ")} WHERE u_id = ?`;
        values.push(id);
        const [result] = await connection.execute(sql, values);
        if (result.affectedRows > 0) {
            return res.status(200).json({ message: "User updated successfully" });
        }
    }

    // MySQL may report 0 changed rows when submitted values already match the stored values.
    const [rows] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [id]);
    if (!rows.length) {
        throw new HttpError(404, "User not found");
    }
    return res.status(200).json({ message: "User updated successfully" });
};

export const deleteUser = async (req, res) => {
    const { id } = req.params;
    if (String(req.user.id) !== String(id)) {
        throw new HttpError(403, "You can only delete your own account");
    }

    const sql = "DELETE FROM user WHERE u_id = ?";
    const [result] = await connection.execute(sql, [id]);
    if (!result.affectedRows) {
        throw new HttpError(404, "User not found");
    }
    return res.status(200).json({ message: "User deleted successfully" });
};
