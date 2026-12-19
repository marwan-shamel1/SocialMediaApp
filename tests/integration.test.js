import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.controller.js";
import { connection } from "../src/DB/connection.db.js";

process.env.JWT_SECRET ||= "integration-test-secret-with-more-than-32-bytes";

let server;
let baseUrl;

const jsonRequest = async (path, { method = "GET", token, body } = {}) => {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const payload = await response.json().catch(() => null);
    return { status: response.status, payload };
};

before(async () => {
    server = await new Promise((resolve, reject) => {
        const instance = createApp().listen(0, "127.0.0.1", () => resolve(instance));
        instance.once("error", reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
            server.closeAllConnections?.();
        });
    }
    await connection.end();
});

test("GET /health reports database connectivity", async () => {
    const { status, payload } = await jsonRequest("/health");
    assert.equal(status, 200);
    assert.deepEqual(payload, { status: "ok", database: "connected" });
});

test("end-to-end social flow: auth, blog ownership, likes, comments, follow, feed, and notifications", async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    const userAEmail = `integ-a-${suffix}@example.com`;
    const userBEmail = `integ-b-${suffix}@example.com`;
    const password = "TestPassword123!";
    const createdUserIds = [];

    try {
        const signupA = await jsonRequest("/auth/signup", {
            method: "POST",
            body: {
                firstName: "Alice",
                middleName: "M",
                lastName: "Tester",
                email: userAEmail,
                password,
                confirmpassword: password
            }
        });
        assert.equal(signupA.status, 201);
        const userAId = signupA.payload.data.id;
        createdUserIds.push(userAId);

        const signupB = await jsonRequest("/auth/signup", {
            method: "POST",
            body: {
                firstName: "Bob",
                middleName: "N",
                lastName: "Tester",
                email: userBEmail,
                password,
                confirmpassword: password
            }
        });
        assert.equal(signupB.status, 201);
        const userBId = signupB.payload.data.id;
        createdUserIds.push(userBId);

        const loginA = await jsonRequest("/auth/login", {
            method: "POST",
            body: { email: userAEmail, password }
        });
        assert.equal(loginA.status, 200);
        const tokenA = loginA.payload.accessToken;

        const loginB = await jsonRequest("/auth/login", {
            method: "POST",
            body: { email: userBEmail, password }
        });
        assert.equal(loginB.status, 200);
        const tokenB = loginB.payload.accessToken;

        const createBlog = await jsonRequest("/blog/create", {
            method: "POST",
            token: tokenA,
            body: { title: "Integration Post", content: "Testing full flow" }
        });
        assert.equal(createBlog.status, 201);
        const blogId = createBlog.payload.data.id;

        const unauthorizedUpdate = await jsonRequest(`/blog/${blogId}`, {
            method: "PATCH",
            token: tokenB,
            body: { title: "Hijacked" }
        });
        assert.equal(unauthorizedUpdate.status, 404);

        const unauthorizedDelete = await jsonRequest(`/blog/${blogId}`, {
            method: "DELETE",
            token: tokenB
        });
        assert.equal(unauthorizedDelete.status, 404);

        const likeRes = await jsonRequest(`/blog/${blogId}/like`, {
            method: "POST",
            token: tokenB
        });
        assert.equal(likeRes.status, 201);

        const commentRes = await jsonRequest(`/blog/${blogId}/comments`, {
            method: "POST",
            token: tokenB,
            body: { content: "Great post!" }
        });
        assert.equal(commentRes.status, 201);

        const followRes = await jsonRequest(`/user/${userAId}/follow`, {
            method: "POST",
            token: tokenB
        });
        assert.equal(followRes.status, 201);

        const feedRes = await jsonRequest("/blog/feed?page=1&limit=10", { token: tokenB });
        assert.equal(feedRes.status, 200);
        const postInFeed = feedRes.payload.data.find((item) => item.b_id === blogId);
        assert.ok(postInFeed);
        assert.equal(Boolean(postInFeed.isLiked), true);
        assert.equal(Number(postInFeed.likesCount), 1);
        assert.equal(Number(postInFeed.commentsCount), 1);

        const unreadRes = await jsonRequest("/notification/unread-count", { token: tokenA });
        assert.equal(unreadRes.status, 200);
        assert.equal(unreadRes.payload.data.unreadCount, 3);

        const readAllRes = await jsonRequest("/notification/read-all", {
            method: "PATCH",
            token: tokenA
        });
        assert.equal(readAllRes.status, 200);
        assert.equal(readAllRes.payload.data.updatedCount, 3);
    } finally {
        if (createdUserIds.length) {
            const placeholders = createdUserIds.map(() => "?").join(", ");
            await connection.execute(`DELETE FROM user WHERE u_id IN (${placeholders})`, createdUserIds);
        }
    }
});
