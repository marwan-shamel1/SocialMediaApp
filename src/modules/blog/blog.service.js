import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";

const sendHttpError = (res, statusCode, message) => {
    const error = new HttpError(statusCode, message);
    return res.status(error.statusCode).json({ message: error.message });
};

const blogSelect = (userId) => `SELECT b.b_id, b.b_title, b.b_content, b.b_createdAt, b.b_updatedAt,
                                      u.u_id AS authorId, u.u_firstName AS authorFirstName,
                                      u.u_middleName AS authorMiddleName, u.u_lastName AS authorLastName,
                                      (SELECT COUNT(*) FROM likes AS l WHERE l.l_blog_id = b.b_id) AS likesCount,
                                      (SELECT COUNT(*) FROM comments AS c WHERE c.c_blog_id = b.b_id) AS commentsCount
                                      ${userId === undefined ? "" : ", EXISTS (SELECT 1 FROM likes AS own_like WHERE own_like.l_blog_id = b.b_id AND own_like.l_user_id = ?) AS isLiked"}
                               FROM blogs AS b
                               INNER JOIN user AS u ON u.u_id = b.b_author_id`;

const loadPaginatedBlogs = async (req, res, { where = "", values = [], message }) => {
    const { page, limit, offset } = req.pagination;
    const userId = req.user?.id;
    const countSql = `SELECT COUNT(*) AS totalItems FROM blogs AS b ${where}`;
    const [countRows] = await connection.execute(countSql, values);

    const totalItems = Number(countRows[0].totalItems);
    const sql = `${blogSelect(userId)} ${where} ORDER BY b.b_createdAt DESC LIMIT ? OFFSET ?`;
    const queryValues = [...(userId === undefined ? [] : [userId]), ...values, limit, offset];
    const [data] = await connection.execute(sql, queryValues);
    return res.status(200).json({
        message,
        data,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages: Math.ceil(totalItems / limit)
        }
    });
};

export const create = async (req, res) => {
    const { title, content } = req.body;
    const authorId = req.user.id;
    const findAuthor = "SELECT u_id FROM user WHERE u_id = ?";

    const [users] = await connection.execute(findAuthor, [authorId]);
    if (!users.length) {
        return sendHttpError(res, 401, "Account no longer exists");
    }

    const insertQuery = "INSERT INTO blogs (b_title, b_content, b_author_id) VALUES (?, ?, ?)";
    const [result] = await connection.execute(insertQuery, [title, content, authorId]);
    return res.status(201).json({
        message: "Blog created successfully",
        data: { id: result.insertId, title, content, authorId }
    });
};

export const list = async (req, res) => {
    return loadPaginatedBlogs(req, res, {
        message: "Blogs loaded successfully"
    });
};

export const listByUser = async (req, res) => {
    const userId = req.params.id;
    const [users] = await connection.execute("SELECT u_id FROM user WHERE u_id = ?", [userId]);
    if (!users.length) {
        return sendHttpError(res, 404, "User not found");
    }

    return loadPaginatedBlogs(req, res, {
        where: "WHERE b.b_author_id = ?",
        values: [userId],
        message: "User blogs loaded successfully"
    });
};

export const listMyBlogs = async (req, res) => {
    return loadPaginatedBlogs(req, res, {
        where: "WHERE b.b_author_id = ?",
        values: [req.user.id],
        message: "Your blogs loaded successfully"
    });
};

export const feed = async (req, res) => {
    const userId = req.user.id;
    const { page, limit, offset } = req.pagination;
    const joins = "INNER JOIN follows AS f ON f.f_following_id = b.b_author_id";
    const where = "WHERE f.f_follower_id = ?";
    const countSql = `SELECT COUNT(*) AS totalItems FROM blogs AS b ${joins} ${where}`;

    const [countRows] = await connection.execute(countSql, [userId]);
    const totalItems = Number(countRows[0].totalItems);
    const sql = `${blogSelect(userId)} ${joins} ${where} ORDER BY b.b_createdAt DESC, b.b_id DESC LIMIT ? OFFSET ?`;
    const [data] = await connection.execute(sql, [userId, userId, limit, offset]);
    return res.status(200).json({
        message: "Feed loaded successfully",
        data,
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    });
};

export const getById = async (req, res) => {
    const userId = req.user?.id;
    const sql = `${blogSelect(userId)} WHERE b.b_id = ?`;
    const values = [...(userId === undefined ? [] : [userId]), req.params.id];
    const [data] = await connection.execute(sql, values);
    if (!data.length) {
        return sendHttpError(res, 404, "Blog not found");
    }
    return res.status(200).json({ message: "Blog loaded successfully", data: data[0] });
};

export const update = async (req, res) => {
    const assignments = [];
    const values = [];
    if (Object.hasOwn(req.body, "title")) {
        assignments.push("b_title = ?");
        values.push(req.body.title);
    }
    if (Object.hasOwn(req.body, "content")) {
        assignments.push("b_content = ?");
        values.push(req.body.content);
    }

    const sql = `UPDATE blogs SET ${assignments.join(", ")} WHERE b_id = ? AND b_author_id = ?`;
    values.push(req.params.id, req.user.id);
    const [result] = await connection.execute(sql, values);
    if (result.affectedRows > 0) {
        return res.status(200).json({ message: "Blog updated successfully" });
    }

    // Distinguish an unchanged owned blog from a missing or non-owned blog.
    // Missing and non-owned blogs both return 404 to avoid revealing their existence.
    const checkSql = "SELECT b_author_id FROM blogs WHERE b_id = ?";
    const [blogs] = await connection.execute(checkSql, [req.params.id]);
    if (!blogs.length || Number(blogs[0].b_author_id) !== Number(req.user.id)) {
        return sendHttpError(res, 404, "Blog not found");
    }
    return res.status(200).json({ message: "Blog updated successfully" });
};

export const deleteBlog = async (req, res) => {
    const sql = "DELETE FROM blogs WHERE b_id = ? AND b_author_id = ?";
    const [result] = await connection.execute(sql, [req.params.id, req.user.id]);
    if (!result.affectedRows) {
        return sendHttpError(res, 404, "Blog not found");
    }
    return res.status(200).json({ message: "Blog deleted successfully" });
};

export const searchBlog = async (req, res) => {
    const { searchKey } = req.query;
    if (typeof searchKey !== "string" || !searchKey.trim()) {
        return sendHttpError(res, 400, "searchKey is required");
    }

    return loadPaginatedBlogs(req, res, {
        where: "WHERE b.b_title LIKE ?",
        values: [`%${searchKey.trim()}%`],
        message: "Blogs found"
    });
};
