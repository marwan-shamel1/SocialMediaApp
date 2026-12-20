import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { connection } from "../../DB/connection.db.js";

const getAllowedOrigins = () => (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const positiveId = (value) => Number.isSafeInteger(value) && value > 0;
const userRoom = (userId) => `user:${userId}`;
const presenceRoom = (userId) => `presence:${userId}`;
const typingPairKey = (senderId, recipientId) => `${senderId}:${recipientId}`;

function sendAck(acknowledge, value) {
    if (typeof acknowledge === "function") acknowledge(value);
}

async function hasExistingConversation(firstUserId, secondUserId) {
    const [rows] = await connection.execute(
        `SELECT 1 FROM chat_messages
         WHERE (cm_sender_id = ? AND cm_recipient_id = ?)
            OR (cm_sender_id = ? AND cm_recipient_id = ?)
         LIMIT 1`,
        [firstUserId, secondUserId, secondUserId, firstUserId]
    );
    return rows.length > 0;
}

export function attachChatSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin(origin, callback) {
                const allowedOrigins = getAllowedOrigins();
                if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
                return callback(new Error("Origin is not allowed"));
            },
            methods: ["GET", "POST"]
        },
        maxHttpBufferSize: 100_000
    });
    const onlineUsers = new Map();
    const typingSocketsByPair = new Map();

    io.use(async (socket, next) => {
        const secret = process.env.JWT_SECRET;
        if (!secret) return next(new Error("Authentication is not configured"));

        const authToken = socket.handshake.auth?.token;
        const header = socket.handshake.headers.authorization;
        const token = typeof authToken === "string"
            ? authToken.replace(/^Bearer\s+/i, "").trim()
            : typeof header === "string" && /^Bearer\s+\S+$/i.test(header)
                ? header.replace(/^Bearer\s+/i, "").trim()
                : "";
        if (!token) return next(new Error("Authentication required"));

        try {
            const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
            const userId = Number(payload.sub);
            if (!positiveId(userId)) return next(new Error("Authentication failed"));
            const [users] = await connection.execute("SELECT u_id FROM `user` WHERE u_id = ?", [userId]);
            if (!users.length) return next(new Error("Authentication failed"));
            socket.data.userId = userId;
            return next();
        } catch {
            return next(new Error("Authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        const senderId = socket.data.userId;
        socket.join(userRoom(senderId));
        socket.data.presenceSubscriptions = new Set();
        socket.data.pendingPresenceSubscriptions = new Set();
        socket.data.typingPairs = new Map();
        let sentAt = [];
        let typingEventTimes = [];

        const socketsForUser = onlineUsers.get(senderId) || new Set();
        const wasAlreadyOnline = socketsForUser.size > 0;
        socketsForUser.add(socket.id);
        onlineUsers.set(senderId, socketsForUser);
        if (!wasAlreadyOnline) {
            io.to(presenceRoom(senderId)).emit("presence_update", { userId: senderId, isOnline: true });
        }

        socket.on("watch_presence", async (payload, acknowledge) => {
            const targetUserId = payload?.userId;
            if (!positiveId(targetUserId) || targetUserId === senderId) {
                return sendAck(acknowledge, { ok: false, error: { code: "INVALID_USER", message: "A different valid user id is required" } });
            }

            socket.data.pendingPresenceSubscriptions.add(targetUserId);
            try {
                const allowed = await hasExistingConversation(senderId, targetUserId);
                if (!allowed) {
                    socket.data.pendingPresenceSubscriptions.delete(targetUserId);
                    return sendAck(acknowledge, { ok: true, data: { userId: targetUserId, available: false, isOnline: false } });
                }
                if (!socket.data.pendingPresenceSubscriptions.has(targetUserId)) {
                    return sendAck(acknowledge, { ok: false, error: { code: "WATCH_CANCELLED", message: "Presence subscription was cancelled" } });
                }
                socket.data.pendingPresenceSubscriptions.delete(targetUserId);
                socket.data.presenceSubscriptions.add(targetUserId);
                await socket.join(presenceRoom(targetUserId));
                return sendAck(acknowledge, {
                    ok: true,
                    data: { userId: targetUserId, available: true, isOnline: onlineUsers.has(targetUserId) }
                });
            } catch (error) {
                socket.data.pendingPresenceSubscriptions.delete(targetUserId);
                console.error("Presence subscription failed:", error.message);
                return sendAck(acknowledge, { ok: false, error: { code: "PRESENCE_UNAVAILABLE", message: "Presence is temporarily unavailable" } });
            }
        });

        socket.on("unwatch_presence", (payload) => {
            const targetUserId = payload?.userId;
            if (!positiveId(targetUserId)) return;
            socket.data.pendingPresenceSubscriptions.delete(targetUserId);
            socket.data.presenceSubscriptions.delete(targetUserId);
            socket.leave(presenceRoom(targetUserId));
        });

        socket.on("typing_status", async (payload, acknowledge) => {
            const recipientId = payload?.recipientId;
            const isTyping = payload?.isTyping;
            if (!positiveId(recipientId) || recipientId === senderId || typeof isTyping !== "boolean") {
                return sendAck(acknowledge, { ok: false, error: { code: "INVALID_TYPING_STATUS", message: "A recipient and boolean typing state are required" } });
            }

            const now = Date.now();
            typingEventTimes = typingEventTimes.filter((timestamp) => now - timestamp < 60_000);
            if (typingEventTimes.length >= 60) {
                return sendAck(acknowledge, { ok: false, error: { code: "RATE_LIMITED", message: "Typing updates are temporarily limited" } });
            }
            typingEventTimes.push(now);

            try {
                if (!(await hasExistingConversation(senderId, recipientId))) {
                    return sendAck(acknowledge, { ok: false, error: { code: "NO_CONVERSATION", message: "Typing status is only available in an existing conversation" } });
                }

                const pairKey = typingPairKey(senderId, recipientId);
                let typingSockets = typingSocketsByPair.get(pairKey);
                if (isTyping) {
                    if (!typingSockets) {
                        typingSockets = new Set();
                        typingSocketsByPair.set(pairKey, typingSockets);
                    }
                    const alreadyTyping = typingSockets.size > 0;
                    typingSockets.add(socket.id);
                    socket.data.typingPairs.set(pairKey, recipientId);
                    if (!alreadyTyping) io.to(userRoom(recipientId)).emit("typing_update", { userId: senderId, isTyping: true });
                } else if (typingSockets?.delete(socket.id)) {
                    socket.data.typingPairs.delete(pairKey);
                    if (typingSockets.size === 0) {
                        typingSocketsByPair.delete(pairKey);
                        io.to(userRoom(recipientId)).emit("typing_update", { userId: senderId, isTyping: false });
                    }
                }
                return sendAck(acknowledge, { ok: true });
            } catch (error) {
                console.error("Typing update failed:", error.message);
                return sendAck(acknowledge, { ok: false, error: { code: "TYPING_UNAVAILABLE", message: "Typing status is temporarily unavailable" } });
            }
        });

        socket.on("send_message", async (payload, acknowledge) => {
            const now = Date.now();
            sentAt = sentAt.filter((timestamp) => now - timestamp < 60_000);
            if (sentAt.length >= 30) {
                return sendAck(acknowledge, { ok: false, error: { code: "RATE_LIMITED", message: "Too many messages. Try again shortly." } });
            }

            const recipientId = payload?.recipientId;
            const content = typeof payload?.content === "string" ? payload.content.trim() : "";
            if (!positiveId(recipientId)) {
                return sendAck(acknowledge, { ok: false, error: { code: "INVALID_RECIPIENT", message: "recipientId must be a positive integer" } });
            }
            if (recipientId === senderId) {
                return sendAck(acknowledge, { ok: false, error: { code: "SELF_CHAT", message: "You cannot message yourself" } });
            }
            if (!content || [...content].length > 5000) {
                return sendAck(acknowledge, { ok: false, error: { code: "INVALID_CONTENT", message: "Message must contain 1 to 5000 characters" } });
            }

            try {
                const [recipients] = await connection.execute("SELECT u_id FROM `user` WHERE u_id = ?", [recipientId]);
                if (!recipients.length) {
                    return sendAck(acknowledge, { ok: false, error: { code: "RECIPIENT_NOT_FOUND", message: "Recipient not found" } });
                }

                sentAt.push(now);
                const [insertResult] = await connection.execute(
                    "INSERT INTO chat_messages (cm_sender_id, cm_recipient_id, cm_content) VALUES (?, ?, ?)",
                    [senderId, recipientId, content]
                );
                const [rows] = await connection.execute(
                    `SELECT m.cm_id AS messageId,
                            m.cm_sender_id AS senderId,
                            m.cm_recipient_id AS recipientId,
                            m.cm_content AS content,
                            m.cm_createdAt AS createdAt,
                            CONCAT_WS(' ', NULLIF(sender.u_firstName, ''), NULLIF(sender.u_middleName, ''), sender.u_lastName) AS senderName,
                            CONCAT_WS(' ', NULLIF(recipient.u_firstName, ''), NULLIF(recipient.u_middleName, ''), recipient.u_lastName) AS recipientName
                     FROM chat_messages m
                     JOIN \`user\` sender ON sender.u_id = m.cm_sender_id
                     JOIN \`user\` recipient ON recipient.u_id = m.cm_recipient_id
                     WHERE m.cm_id = ?`,
                    [insertResult.insertId]
                );
                const message = {
                    ...rows[0],
                    messageId: Number(rows[0].messageId),
                    senderId: Number(rows[0].senderId),
                    recipientId: Number(rows[0].recipientId)
                };
                io.to(userRoom(senderId)).to(userRoom(recipientId)).emit("new_message", message);
                return sendAck(acknowledge, { ok: true, data: message });
            } catch (error) {
                console.error("Socket message persistence failed:", error.message);
                return sendAck(acknowledge, { ok: false, error: { code: "MESSAGE_SAVE_FAILED", message: "Message could not be sent" } });
            }
        });

        socket.on("disconnect", () => {
            const connectedSockets = onlineUsers.get(senderId);
            connectedSockets?.delete(socket.id);
            if (connectedSockets?.size === 0) {
                onlineUsers.delete(senderId);
                io.to(presenceRoom(senderId)).emit("presence_update", { userId: senderId, isOnline: false });
            }

            for (const [pairKey, recipientId] of socket.data.typingPairs) {
                const typingSockets = typingSocketsByPair.get(pairKey);
                typingSockets?.delete(socket.id);
                if (typingSockets?.size === 0) {
                    typingSocketsByPair.delete(pairKey);
                    io.to(userRoom(recipientId)).emit("typing_update", { userId: senderId, isTyping: false });
                }
            }
            socket.data.typingPairs.clear();
        });
    });

    return io;
}
