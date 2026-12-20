import assert from "node:assert/strict";
import { test } from "node:test";
import { validateChatUserId, validateMessageHistoryQuery } from "../src/modules/chat/chat.validation.js";

function runMiddleware(middleware, { params = {}, query = {}, userId = 1 } = {}) {
    const result = { statusCode: null, body: null, nextCalled: false };
    const req = { params, query, user: { id: userId } };
    const res = {
        status(statusCode) { result.statusCode = statusCode; return this; },
        json(body) { result.body = body; return this; }
    };
    middleware(req, res, () => { result.nextCalled = true; });
    result.req = req;
    return result;
}

test("chat user id validation accepts another positive integer user", () => {
    const result = runMiddleware(validateChatUserId, { params: { userId: "2" }, userId: 1 });
    assert.equal(result.nextCalled, true);
    assert.equal(result.statusCode, null);
});

test("chat user id validation rejects malformed ids", () => {
    for (const userId of ["0", "-3", "abc", "1.5", "9007199254740992"]) {
        const result = runMiddleware(validateChatUserId, { params: { userId }, userId: 1 });
        assert.equal(result.statusCode, 400, `expected ${userId} to be rejected`);
        assert.equal(result.nextCalled, false);
    }
});

test("chat user id validation prevents a self conversation", () => {
    const result = runMiddleware(validateChatUserId, { params: { userId: "1" }, userId: 1 });
    assert.equal(result.statusCode, 400);
    assert.match(result.body.errors[0], /another user/);
});

test("message history query uses the default cursor page size", () => {
    const result = runMiddleware(validateMessageHistoryQuery);
    assert.equal(result.nextCalled, true);
    assert.deepEqual(result.req.chatHistory, { limit: 50, before: null });
});

test("message history query accepts a bounded limit and positive cursor", () => {
    const result = runMiddleware(validateMessageHistoryQuery, { query: { limit: "25", before: "400" } });
    assert.equal(result.nextCalled, true);
    assert.deepEqual(result.req.chatHistory, { limit: 25, before: 400 });
});

test("message history query rejects limits above 100 and invalid cursors", () => {
    for (const query of [{ limit: "101" }, { limit: "0" }, { before: "0" }, { before: "x" }]) {
        const result = runMiddleware(validateMessageHistoryQuery, { query });
        assert.equal(result.statusCode, 400, `expected query ${JSON.stringify(query)} to be rejected`);
        assert.equal(result.nextCalled, false);
    }
});
