import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";
import { createNotification } from "../notification/notification.service.js";

const commentSelect = `SELECT c.c_id, c.c_content, c.c_createdAt, c.c_updatedAt,
                              c.c_blog_id AS blogId, c.c_user_id AS authorId,
                              u.u_firstName AS authorFirstName,
                              u.u_middleName AS authorMiddleName,
                              u.u_lastName AS authorLastName
                       FROM comments AS c
                       INNER JOIN user AS u ON u.u_id = c.c_user_id`;

const verifyBlog = async (blogId) => {
    const [rows] = await connection.execute(
        "SELECT b_id, b_author_id FROM blogs WHERE b_id = ?",
        [blogId]
    );
    if (!rows.length) throw new HttpError(404, "Blog not found");
    return rows[0];
};

export const likeBlog = async (req, res) => {
    const blogId = req.params.id;
    const userId = req.user.id;
    const blog = await verifyBlog(blogId);

    try {
        await connection.execute("INSERT INTO likes (l_user_id, l_blog_id) VALUES (?, ?)", [userId, blogId]);
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(200).json({ message: "Blog is already liked" });
        }
        if (err.code === "ER_NO_REFERENCED_ROW_2") {
            const [users] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [userId]);
            if (!users.length) throw new HttpError(401, "Account no longer exists");
            throw new HttpError(404, "Blog not found");
        }
        throw err;
    }

    if (blog.b_author_id && Number(blog.b_author_id) !== Number(userId)) {
        try {
            await createNotification({
                recipientId: blog.b_author_id,
                actorId: userId,
                type: "like",
                blogId
            });
        } catch (notificationError) {
            console.error("Failed to create like notification", notificationError.message);
        }
    }
    return res.status(201).json({ message: "Blog liked successfully" });
};

export const unlikeBlog = async (req, res) => {
    const blogId = req.params.id;
    await verifyBlog(blogId);
    await connection.execute(
        "DELETE FROM likes WHERE l_user_id = ? AND l_blog_id = ?",
        [req.user.id, blogId]
    );
    return res.status(200).json({ message: "Blog unliked successfully" });
};

export const listLikes = async (req, res) => {
    const blogId = req.params.id;
    const { page, limit, offset } = req.pagination;
    await verifyBlog(blogId);

    const [countRows] = await connection.execute(
        "SELECT COUNT(*) AS totalItems FROM likes WHERE l_blog_id = ?",
        [blogId]
    );
    const totalItems = Number(countRows[0].totalItems);
    const sql = `SELECT u.u_id AS userId, u.u_firstName AS firstName,
                        u.u_middleName AS middleName, u.u_lastName AS lastName,
                        l.l_createdAt AS likedAt
                 FROM likes AS l
                 INNER JOIN user AS u ON u.u_id = l.l_user_id
                 WHERE l.l_blog_id = ?
                 ORDER BY l.l_createdAt DESC, u.u_id DESC
                 LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [blogId, limit, offset]);
    return res.status(200).json({
        message: "Likes loaded successfully",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const listComments = async (req, res) => {
    const blogId = req.params.id;
    const { page, limit, offset } = req.pagination;
    await verifyBlog(blogId);

    const [countRows] = await connection.execute(
        "SELECT COUNT(*) AS totalItems FROM comments WHERE c_blog_id = ?",
        [blogId]
    );
    const totalItems = Number(countRows[0].totalItems);
    const sql = `${commentSelect} WHERE c.c_blog_id = ? ORDER BY c.c_createdAt DESC, c.c_id DESC LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [blogId, limit, offset]);
    return res.status(200).json({
        message: "Comments loaded successfully",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const createComment = async (req, res) => {
    const blogId = req.params.id;
    const userId = req.user.id;
    const blog = await verifyBlog(blogId);
    const [users] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [userId]);
    if (!users.length) throw new HttpError(401, "Account no longer exists");

    const [result] = await connection.execute(
        "INSERT INTO comments (c_content, c_user_id, c_blog_id) VALUES (?, ?, ?)",
        [req.body.content, userId, blogId]
    );

    if (blog.b_author_id && Number(blog.b_author_id) !== Number(userId)) {
        try {
            await createNotification({
                recipientId: blog.b_author_id,
                actorId: userId,
                type: "comment",
                blogId,
                commentId: result.insertId
            });
        } catch (notificationError) {
            console.error("Failed to create comment notification", notificationError.message);
        }
    }

    const selectSql = `${commentSelect} WHERE c.c_id = ?`;
    const [rows] = await connection.execute(selectSql, [result.insertId]);
    return res.status(201).json({ message: "Comment created successfully", data: rows[0] });
};

export const updateComment = async (req, res) => {
    const commentId = req.params.commentId;
    const userId = req.user.id;
    const sql = "UPDATE comments SET c_content = ? WHERE c_id = ? AND c_user_id = ?";
    const [result] = await connection.execute(sql, [req.body.content, commentId, userId]);
    if (result.affectedRows > 0) {
        return res.status(200).json({ message: "Comment updated successfully" });
    }

    const [rows] = await connection.execute("SELECT c_user_id FROM comments WHERE c_id = ?", [commentId]);
    if (!rows.length || Number(rows[0].c_user_id) !== Number(userId)) {
        throw new HttpError(404, "Comment not found");
    }
    return res.status(200).json({ message: "Comment updated successfully" });
};

export const deleteComment = async (req, res) => {
    const commentId = req.params.commentId;
    const userId = req.user.id;
    const sql = `DELETE FROM comments
                 WHERE c_id = ?
                   AND (c_user_id = ? OR c_blog_id IN (
                       SELECT b_id FROM blogs WHERE b_author_id = ?
                   ))`;
    const [result] = await connection.execute(sql, [commentId, userId, userId]);
    if (result.affectedRows > 0) {
        return res.status(200).json({ message: "Comment deleted successfully" });
    }
    throw new HttpError(404, "Comment not found");
};
