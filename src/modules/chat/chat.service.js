import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";

const nameSql = "CONCAT_WS(' ', u.u_firstName, NULLIF(u.u_middleName, ''), u.u_lastName)";

export const listConversations = async (req, res) => {
    const currentUserId = req.user.id;
    const sql = `SELECT u.u_id AS userId,
                        ${nameSql} AS fullName,
                        m.cm_id AS messageId,
                        m.cm_content AS lastMessage,
                        m.cm_createdAt AS lastMessageAt,
                        (m.cm_sender_id = ?) AS lastMessageIsMine
                 FROM (
                     SELECT CASE WHEN cm_sender_id = ? THEN cm_recipient_id ELSE cm_sender_id END AS otherUserId,
                            MAX(cm_id) AS latestMessageId
                     FROM chat_messages
                     WHERE cm_sender_id = ? OR cm_recipient_id = ?
                     GROUP BY otherUserId
                 ) latest
                 JOIN chat_messages m ON m.cm_id = latest.latestMessageId
                 JOIN \`user\` u ON u.u_id = latest.otherUserId
                 ORDER BY m.cm_id DESC`;
    const [data] = await connection.execute(sql, [currentUserId, currentUserId, currentUserId, currentUserId]);
    return res.status(200).json({ message: "Conversations loaded", data });
};

export const listMessages = async (req, res) => {
    const currentUserId = req.user.id;
    const otherUserId = Number(req.params.userId);
    const { limit, before } = req.chatHistory;

    const [users] = await connection.execute("SELECT u_id FROM `user` WHERE u_id = ?", [otherUserId]);
    if (!users.length) throw new HttpError(404, "User not found");

    const cursorCondition = before === null ? "" : "AND m.cm_id < ?";
    const sql = `SELECT m.cm_id AS messageId,
                        m.cm_sender_id AS senderId,
                        m.cm_recipient_id AS recipientId,
                        m.cm_content AS content,
                        m.cm_createdAt AS createdAt,
                        CONCAT_WS(' ', NULLIF(sender.u_firstName, ''), NULLIF(sender.u_middleName, ''), sender.u_lastName) AS senderName,
                        CONCAT_WS(' ', NULLIF(recipient.u_firstName, ''), NULLIF(recipient.u_middleName, ''), recipient.u_lastName) AS recipientName
                 FROM chat_messages m
                 JOIN \`user\` sender ON sender.u_id = m.cm_sender_id
                 JOIN \`user\` recipient ON recipient.u_id = m.cm_recipient_id
                 WHERE ((m.cm_sender_id = ? AND m.cm_recipient_id = ?)
                     OR (m.cm_sender_id = ? AND m.cm_recipient_id = ?))
                     ${cursorCondition}
                 ORDER BY m.cm_id DESC
                 LIMIT ?`;
    const params = [currentUserId, otherUserId, otherUserId, currentUserId];
    if (before !== null) params.push(before);
    params.push(limit + 1);

    const [rows] = await connection.execute(sql, params);
    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const nextBefore = hasMore ? Number(pageRows[pageRows.length - 1].messageId) : null;
    const data = pageRows.reverse().map((row) => ({
        ...row,
        messageId: Number(row.messageId),
        senderId: Number(row.senderId),
        recipientId: Number(row.recipientId)
    }));

    return res.status(200).json({
        message: "Messages loaded",
        data,
        pagination: { limit, hasMore, nextBefore }
    });
};
