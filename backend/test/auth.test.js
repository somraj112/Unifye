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

test("two logins for one account have distinct Calendar sessions, even within one second", async t => {
  const { login } = require("../controller/user.controller");
  const user = { _id: "first", password: "hash", toObject: () => ({ _id: "first" }) };
  t.mock.method(Date, "now", () => 1800000000000);
  t.mock.method(User, "findOne", () => ({ select: async () => user }));
  t.mock.method(User, "findById", () => ({ select: async () => user }));
  t.mock.method(require("bcryptjs"), "compare", async () => true);

  async function session() {
    const res = {
      cookie() {},
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; },
    };
    await login({ body: { email: "test@example.invalid", password: "sample" } }, res);
    assert.equal(res.code, 200);
    const req = { headers: { authorization: "Bearer " + res.body.token } };
    await auth(req, res, () => {});
    assert.equal(req.user._id, user._id);
    assert.ok(req.sessionHash);
    assert.notEqual(req.sessionHash, res.body.token);
    return req.sessionHash;
  }
  assert.notEqual(await session(), await session());
});
