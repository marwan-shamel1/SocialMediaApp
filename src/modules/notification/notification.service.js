import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";

export const createNotification = async ({ recipientId, actorId, type, blogId = null, commentId = null }) => {
    if (Number(recipientId) === Number(actorId)) return;

    const sql = `INSERT INTO notifications
                     (n_recipient_id, n_actor_id, n_type, n_blog_id, n_comment_id)
                 VALUES (?, ?, ?, ?, ?)`;
    const [result] = await connection.execute(sql, [recipientId, actorId, type, blogId, commentId]);
    return result;
};

export const list = async (req, res) => {
    const userId = req.user.id;
    const { page, limit, offset } = req.pagination;

    const [countRows] = await connection.execute(
        "SELECT COUNT(*) AS totalItems FROM notifications WHERE n_recipient_id = ?",
        [userId]
    );
    const totalItems = Number(countRows[0].totalItems);
    const sql = `SELECT n.n_id AS notificationId, n.n_type AS type,
                        n.n_isRead AS isRead, n.n_createdAt AS createdAt,
                        n.n_actor_id AS actorId,
                        a.u_firstName AS actorFirstName,
                        a.u_middleName AS actorMiddleName,
                        a.u_lastName AS actorLastName,
                        n.n_blog_id AS blogId, b.b_title AS blogTitle,
                        n.n_comment_id AS commentId, c.c_content AS commentContent
                 FROM notifications AS n
                 INNER JOIN user AS a ON a.u_id = n.n_actor_id
                 LEFT JOIN blogs AS b ON b.b_id = n.n_blog_id
                 LEFT JOIN comments AS c ON c.c_id = n.n_comment_id
                 WHERE n.n_recipient_id = ?
                 ORDER BY n.n_createdAt DESC, n.n_id DESC
                 LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [userId, limit, offset]);
    return res.status(200).json({
        message: "Notifications loaded successfully",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const unreadCount = async (req, res) => {
    const sql = "SELECT COUNT(*) AS unreadCount FROM notifications WHERE n_recipient_id = ? AND n_isRead = 0";
    const [rows] = await connection.execute(sql, [req.user.id]);
    return res.status(200).json({ message: "Unread notification count loaded", data: { unreadCount: Number(rows[0].unreadCount) } });
};

export const markRead = async (req, res) => {
    const userId = req.user.id;
    const notificationId = req.params.id;
    const sql = "UPDATE notifications SET n_isRead = 1 WHERE n_id = ? AND n_recipient_id = ?";

    const [result] = await connection.execute(sql, [notificationId, userId]);
    if (result.affectedRows > 0) {
        return res.status(200).json({ message: "Notification marked as read" });
    }

    const [rows] = await connection.execute(
        "SELECT n_id FROM notifications WHERE n_id = ? AND n_recipient_id = ?",
        [notificationId, userId]
    );
    if (!rows.length) throw new HttpError(404, "Notification not found");
    return res.status(200).json({ message: "Notification was already read" });
};

export const markAllRead = async (req, res) => {
    const sql = "UPDATE notifications SET n_isRead = 1 WHERE n_recipient_id = ? AND n_isRead = 0";
    const [result] = await connection.execute(sql, [req.user.id]);
    return res.status(200).json({
        message: "Notifications marked as read",
        data: { updatedCount: result.affectedRows }
    });
};
