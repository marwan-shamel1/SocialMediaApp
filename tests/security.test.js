import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.controller.js";
import { connection } from "../src/DB/connection.db.js";
import { authenticateToken, optionalAuthenticateToken } from "../src/modules/auth/auth.middleware.js";

process.env.JWT_SECRET ||= "unit-test-secret-with-more-than-32-bytes";

const createResponse = () => ({
    statusCode: undefined,
    body: undefined,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(payload) {
        this.body = payload;
        return this;
    }
});

let server;
let baseUrl;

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

test("required authentication rejects a missing token", () => {
    const req = { get: () => undefined };
    const res = createResponse();
    let nextCalled = false;

    authenticateToken(req, res, () => { nextCalled = true; });

    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, "Authentication token is required");
    assert.equal(nextCalled, false);
});

test("optional authentication accepts no token and validates a provided token", () => {
    const noTokenReq = { get: () => undefined };
    const noTokenRes = createResponse();
    let noTokenNextCalled = false;
    optionalAuthenticateToken(noTokenReq, noTokenRes, () => { noTokenNextCalled = true; });
    assert.equal(noTokenNextCalled, true);

    const token = jwt.sign({ sub: "42" }, process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1m" });
    const tokenReq = { get: () => `Bearer ${token}` };
    const tokenRes = createResponse();
    let tokenNextCalled = false;
    optionalAuthenticateToken(tokenReq, tokenRes, () => { tokenNextCalled = true; });
    assert.equal(tokenNextCalled, true);
    assert.deepEqual(tokenReq.user, { id: 42 });
});

test("optional authentication rejects an invalid provided token", () => {
    const req = { get: () => "Bearer invalid.token.value" };
    const res = createResponse();
    let nextCalled = false;

    optionalAuthenticateToken(req, res, () => { nextCalled = true; });

    assert.equal(res.statusCode, 401);
    assert.equal(nextCalled, false);
});

test("CORS preflight is answered for the configured local frontend origin", async () => {
    const response = await fetch(`${baseUrl}/auth/login`, {
        method: "OPTIONS",
        headers: {
            Origin: "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type"
        }
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:5173");
});

test("security headers are added to API responses", async () => {
    const response = await fetch(`${baseUrl}/not-a-route`);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("malformed JSON receives the centralized JSON error response", async () => {
    const response = await fetch(`${baseUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{"
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: "Malformed JSON request" });
});

test("unknown routes return a JSON 404 response", async () => {
    const response = await fetch(`${baseUrl}/route-that-does-not-exist`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { message: "Route not found" });
});

test("login attempts are rate limited after ten requests in the window", async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
        const response = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "invalid@example.com", password: "wrong" })
        });
        statuses.push(response.status);
        await response.arrayBuffer();
    }

    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(401));
    assert.equal(statuses[10], 429);
});
