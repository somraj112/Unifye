const { test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middleware/auth.middleware");

process.env.JWT_SECRET = "test-only-signing-key";
const cookie = jwt.sign({ id: "first" }, process.env.JWT_SECRET);

async function authenticate(t, authorization) {
  t.mock.method(User, "findById", id => ({ select: async () => ({ _id: id }) }));
  const req = { cookies: { token: cookie }, headers: { authorization } };
  const res = {
    status(code) { this.code = code; return this; },
    json() {},
  };
  await auth(req, res, () => {});
  return req.user?._id ?? res.code;
}

test("an explicit account wins over a previous sign-in cookie", async t => {
  const token = jwt.sign({ id: "second" }, process.env.JWT_SECRET);
  assert.equal(await authenticate(t, "Bearer " + token), "second");
});

test("invalid Authorization cannot silently use another account's cookie", async t => {
  assert.equal(await authenticate(t, "Bearer invalid"), 401);
});

test("cookie-only clients still work", async t => {
  assert.equal(await authenticate(t), "first");
});
