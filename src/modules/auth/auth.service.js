import { connection } from "../../DB/connection.db.js";
import { HttpError } from "../../http-error.js";
import { hashPassword, comparePassword } from "./password.utils.js";
import { createAccessToken } from "./token.utils.js";

export const signup = async (req, res) => {
    const { firstName, middleName, lastName, email, password } = req.body;
    const find = "SELECT u_id FROM user WHERE u_email = ?";
    const [users] = await connection.execute(find, [email]);

    if (users.length) {
        throw new HttpError(409, "Email is already registered");
    }

    const passwordHash = await hashPassword(password);
    const insert = `INSERT INTO user
        (u_firstName, u_lastName, u_middleName, u_email, u_password)
        VALUES (?, ?, ?, ?, ?)`;

    try {
        const [result] = await connection.execute(
            insert,
            [firstName, lastName, middleName, email, passwordHash]
        );
        return res.status(201).json({
            message: "Account created successfully",
            data: { id: result.insertId, firstName, middleName, lastName, email }
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            throw new HttpError(409, "Email is already registered");
        }
        throw error;
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body;
    const sql = `SELECT u_id, u_firstName, u_middleName, u_lastName, u_email,
                        u_gender, u_DOB, u_createdAt, u_updatedAt, u_password
                 FROM user WHERE u_email = ?`;
    const [users] = await connection.execute(sql, [email]);

    if (!users.length) {
        throw new HttpError(401, "Invalid email or password");
    }

    const user = users[0];
    const passwordMatches = await comparePassword(password, user.u_password);
    if (!passwordMatches) {
        throw new HttpError(401, "Invalid email or password");
    }

    const accessToken = createAccessToken(user.u_id);
    const { u_password, ...safeUser } = user;
    return res.status(200).json({ message: "Login successful", accessToken, data: safeUser });
};
