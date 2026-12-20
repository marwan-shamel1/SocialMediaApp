import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { io as createSocketClient } from "socket.io-client";
import { createApp } from "../src/app.controller.js";
import { connection } from "../src/DB/connection.db.js";
import { createAccessToken } from "../src/modules/auth/token.utils.js";
import { attachChatSocket } from "../src/modules/chat/chat.socket.js";

process.env.JWT_SECRET ||= "chat-integration-test-secret-with-more-than-32-bytes";

let server;
let ioServer;
let baseUrl;
let senderId;
let recipientId;
let senderSocket;
let recipientSocket;

function connectSocket(token) {
    return new Promise((resolve, reject) => {
        const socket = createSocketClient(baseUrl, {
            auth: { token },
            reconnection: false,
            timeout: 5000,
            transports: ["websocket"]
        });
        socket.once("connect", () => resolve(socket));
        socket.once("connect_error", (error) => {
            socket.close();
            reject(error);
        });
    });
}

async function authenticatedGet(path, token) {
    const response = await fetch(`${baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return { status: response.status, payload: await response.json() };
}

before(async () => {
    await connection.execute(
        "INSERT INTO `user` (u_firstName, u_middleName, u_lastName, u_email, u_password) VALUES (?, ?, ?, ?, ?)",
        ["Chat", "Sender", "Test", `chat-sender-${Date.now()}@example.com`, "unused-test-password"]
    ).then(([result]) => { senderId = Number(result.insertId); });
    await connection.execute(
        "INSERT INTO `user` (u_firstName, u_middleName, u_lastName, u_email, u_password) VALUES (?, ?, ?, ?, ?)",
        ["Chat", "Recipient", "Test", `chat-recipient-${Date.now()}@example.com`, "unused-test-password"]
    ).then(([result]) => { recipientId = Number(result.insertId); });

    server = createServer(createApp());
    ioServer = attachChatSocket(server);
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    senderSocket = await connectSocket(createAccessToken(senderId));
    recipientSocket = await connectSocket(createAccessToken(recipientId));
});

after(async () => {
    senderSocket?.disconnect();
    recipientSocket?.disconnect();
    if (ioServer) await new Promise((resolve) => ioServer.close(resolve));
    else if (server?.listening) await new Promise((resolve) => server.close(resolve));
    if (senderId || recipientId) {
        await connection.execute("DELETE FROM `user` WHERE u_id IN (?, ?)", [senderId || -1, recipientId || -1]);
    }
    await connection.end();
});

test("Socket.IO persists a direct message, delivers it, and exposes it through REST", async () => {
    const unavailablePresence = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("watch_presence", { userId: recipientId }, (error, result) => error ? reject(error) : resolve(result));
    });
    assert.equal(unavailablePresence.ok, true);
    assert.equal(unavailablePresence.data.available, false);

    const rejectedTyping = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("typing_status", { recipientId, isTyping: true }, (error, result) => error ? reject(error) : resolve(result));
    });
    assert.equal(rejectedTyping.ok, false);
    assert.equal(rejectedTyping.error.code, "NO_CONVERSATION");

    const incoming = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("recipient did not receive the message")), 5000);
        recipientSocket.once("new_message", (message) => {
            clearTimeout(timeout);
            resolve(message);
        });
    });
    const acknowledgement = new Promise((resolve, reject) => {
        senderSocket.timeout(5000).emit("send_message", {
            recipientId,
            content: "Hello over Socket.IO"
        }, (error, result) => error ? reject(error) : resolve(result));
    });

    const [ack, delivered] = await Promise.all([acknowledgement, incoming]);
    assert.equal(ack.ok, true);
    assert.equal(ack.data.content, "Hello over Socket.IO");
    assert.equal(delivered.messageId, ack.data.messageId);
    assert.equal(delivered.senderId, senderId);
    assert.equal(delivered.recipientId, recipientId);

    const senderToken = createAccessToken(senderId);
    const recipientToken = createAccessToken(recipientId);
    const conversations = await authenticatedGet("/chat/conversations", senderToken);
    assert.equal(conversations.status, 200);
    assert.equal(conversations.payload.data.length, 1);
    assert.equal(Number(conversations.payload.data[0].userId), recipientId);
    assert.equal(conversations.payload.data[0].lastMessage, "Hello over Socket.IO");

    const history = await authenticatedGet(`/chat/${senderId}/messages?limit=10`, recipientToken);
    assert.equal(history.status, 200);
    assert.equal(history.payload.data.length, 1);
    assert.equal(history.payload.data[0].content, "Hello over Socket.IO");
    assert.equal(Number(history.payload.data[0].senderId), senderId);

    const presence = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("watch_presence", { userId: recipientId }, (error, result) => error ? reject(error) : resolve(result));
    });
    assert.equal(presence.ok, true);
    assert.equal(presence.data.available, true);
    assert.equal(presence.data.isOnline, true);

    const typingStarted = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("typing start event was not received")), 3000);
        recipientSocket.once("typing_update", (update) => { clearTimeout(timeout); resolve(update); });
    });
    const typingStartAck = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("typing_status", { recipientId, isTyping: true }, (error, result) => error ? reject(error) : resolve(result));
    });
    assert.equal(typingStartAck.ok, true);
    assert.deepEqual(await typingStarted, { userId: senderId, isTyping: true });

    const typingStopped = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("typing stop event was not received")), 3000);
        recipientSocket.once("typing_update", (update) => { clearTimeout(timeout); resolve(update); });
    });
    const typingStopAck = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("typing_status", { recipientId, isTyping: false }, (error, result) => error ? reject(error) : resolve(result));
    });
    assert.equal(typingStopAck.ok, true);
    assert.deepEqual(await typingStopped, { userId: senderId, isTyping: false });

    const wentOffline = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("offline presence event was not received")), 3000);
        senderSocket.once("presence_update", (update) => { clearTimeout(timeout); resolve(update); });
    });
    recipientSocket.disconnect();
    assert.deepEqual(await wentOffline, { userId: recipientId, isOnline: false });
});

test("Socket.IO rejects attempts to start a direct chat with yourself", async () => {
    const result = await new Promise((resolve, reject) => {
        senderSocket.timeout(3000).emit("send_message", {
            recipientId: senderId,
            content: "This should not be saved"
        }, (error, acknowledgement) => error ? reject(error) : resolve(acknowledgement));
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, "SELF_CHAT");
});
