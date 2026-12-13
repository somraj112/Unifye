const { test } = require("node:test");
const assert = require("node:assert/strict");
const config = require("../config/google");
const GoogleToken = require("../models/GoogleToken");

// Exercise the Google client without accessing a real account or database.
Object.assign(process.env, {
  GOOGLE_CLIENT_ID: "test",
  GOOGLE_CLIENT_SECRET: "test",
  GOOGLE_REDIRECT_URI: "http://localhost/auth/google/callback",
});
const createClient = config.createOAuthClient;
let request;
config.createOAuthClient = () => {
  const client = createClient();
  client.transporter.request = async (options) => request(options);
  return client;
};
const schedule = require("../controller/schedule.controller");
const { getAuthorizedClient, saveTokens } = require("../services/googleAuth.service");

const expired = {
  _id: "record",
  updatedAt: new Date(),
  accessToken: "old",
  expiryDate: new Date(1),
  refreshToken: "refresh",
};

async function run(action = "getSchedule") {
  const req = { user: { _id: "student" }, params: { id: "event" }, body: {} };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; },
  };
  await schedule[action](req, res);
  return res;
}

test("a missing grant prompts for connection, an expired access-only grant for reconnection", async (t) => {
  const find = t.mock.method(GoogleToken, "findOne", async () => null);
  const missing = await run();
  assert.equal(missing.statusCode, 200);
  assert.equal(missing.body.code, "GOOGLE_NOT_CONNECTED");

  find.mock.mockImplementation(async () => ({ ...expired, refreshToken: undefined }));
  const stale = await run();
  assert.equal(stale.statusCode, 200);
  assert.equal(stale.body.code, "GOOGLE_RECONNECT_REQUIRED");
});

test("revoked Google access prompts for reconnection and blocks event changes", async (t) => {
  t.mock.method(GoogleToken, "findOne", async () => expired);
  request = () => {
    throw Object.assign(new Error("invalid_grant"), {
      response: { status: 400, data: { error: "invalid_grant" } },
    });
  };
  for (const action of ["getSchedule", "createSchedule", "updateSchedule", "deleteSchedule"]) {
    const res = await run(action);
    assert.equal(res.statusCode, action === "getSchedule" ? 200 : 403);
    assert.equal(res.body.code, "GOOGLE_RECONNECT_REQUIRED");
    assert.equal(res.body.googleConnected, false);
  }
});

test("a refreshed token is used for events and saved only against the original grant", async (t) => {
  t.mock.method(GoogleToken, "findOne", async () => expired);
  const update = t.mock.method(GoogleToken, "updateOne", async () => {});
  request = ({ url, data, headers }) => {
    if (new URL(url).hostname === "oauth2.googleapis.com") {
      assert.equal(data.get("refresh_token"), "refresh");
      return { data: { access_token: "renewed", expires_in: 3600 } };
    }
    assert.equal(headers.get("authorization"), "Bearer renewed");
    return { data: { items: [{ id: "event" }] } };
  };
  assert.deepEqual((await run()).body, [{ id: "event" }]);
  const [filter, fields] = update.mock.calls[0].arguments;
  assert.deepEqual(filter, { _id: expired._id, updatedAt: expired.updatedAt });
  assert.equal(fields.$set.accessToken, "renewed");
  assert.ok(fields.$set.expiryDate > Date.now());
  assert.ok(!("refreshToken" in fields.$set));
});

test("simultaneous requests use separate Google credentials", async (t) => {
  t.mock.method(GoogleToken, "findOne", async ({ userId }) => ({ accessToken: userId }));
  const [a, b] = await Promise.all(["alice", "bob"].map(getAuthorizedClient));
  assert.equal(a.credentials.access_token, "alice");
  assert.equal(b.credentials.access_token, "bob");
});

test("reconnecting without a new refresh token preserves the previous one", async (t) => {
  const save = t.mock.method(GoogleToken, "findOneAndUpdate", async () => {});
  await saveTokens("student", { access_token: "connected", expiry_date: Date.now() + 3600000 });
  const [, fields] = save.mock.calls[0].arguments;
  assert.equal(fields.$set.accessToken, "connected");
  assert.ok(!("refreshToken" in fields.$set));
});
