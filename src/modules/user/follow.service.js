import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";
import { createNotification } from "../notification/notification.service.js";

const verifyTargetUser = async (userId) => {
    const [rows] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [userId]);
    if (!rows.length) throw new HttpError(404, "User not found");
};

export const followUser = async (req, res) => {
    const followerId = req.user.id;
    const followingId = req.params.id;

    await verifyTargetUser(followingId);

    const sql = "INSERT INTO follows (f_follower_id, f_following_id) VALUES (?, ?)";
    try {
        await connection.execute(sql, [followerId, followingId]);
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(200).json({ message: "You are already following this user" });
        }
        if (err.code === "ER_NO_REFERENCED_ROW_2") {
            const [users] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [followerId]);
            if (!users.length) throw new HttpError(401, "Account no longer exists");
            throw new HttpError(404, "User not found");
        }
        if (err.code === "ER_CHECK_CONSTRAINT_VIOLATED") {
            throw new HttpError(400, "You cannot follow yourself");
        }
        throw err;
    }

    try {
        await createNotification({ recipientId: followingId, actorId: followerId, type: "follow" });
    } catch (notificationError) {
        console.error("Failed to create follow notification", notificationError.message);
    }
    return res.status(201).json({ message: "User followed successfully" });
};

export const unfollowUser = async (req, res) => {
    await verifyTargetUser(req.params.id);
    await connection.execute(
        "DELETE FROM follows WHERE f_follower_id = ? AND f_following_id = ?",
        [req.user.id, req.params.id]
    );
    return res.status(200).json({ message: "User unfollowed successfully" });
};

const listConnections = async (req, res, { listColumn, filterColumn }) => {
    const targetUserId = req.params.id;
    const { page, limit, offset } = req.pagination;

    await verifyTargetUser(targetUserId);
    const [countRows] = await connection.execute(
        `SELECT COUNT(*) AS totalItems FROM follows WHERE ${filterColumn} = ?`,
        [targetUserId]
    );
    const totalItems = Number(countRows[0].totalItems);
    const sql = `SELECT u.u_id AS userId, u.u_firstName AS firstName,
                        u.u_middleName AS middleName, u.u_lastName AS lastName,
                        f.f_createdAt AS followedAt
                 FROM follows AS f
                 INNER JOIN user AS u ON u.u_id = f.${listColumn}
                 WHERE f.${filterColumn} = ?
                 ORDER BY f.f_createdAt DESC, u.u_id DESC
                 LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [targetUserId, limit, offset]);
    return res.status(200).json({
        message: "Follow list loaded successfully",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const listFollowers = (req, res) => listConnections(req, res, {
    listColumn: "f_follower_id",
    filterColumn: "f_following_id"
});

export const listFollowing = (req, res) => listConnections(req, res, {
    listColumn: "f_following_id",
    filterColumn: "f_follower_id"
});
