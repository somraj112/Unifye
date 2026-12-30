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

async function run(action = "getSchedule", query = {}, body = {}) {
  const req = { user: { _id: "student" }, params: { id: "event" }, body, query };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; },
  };
  await schedule[action](req, res);
  return res;
}

test("all-day edits send only calendar dates and preserve Google's exclusive end", async t => {
  t.mock.method(GoogleToken, "findOne", async () => ({ accessToken: "sample" }));
  const patch = t.mock.fn(async ({ requestBody }) => ({ data: requestBody }));
  t.mock.method(config.google, "calendar", () => ({ events: { patch } }));
  const res = await run("updateSchedule", {}, {
    title: "Study break", startDate: "2030-12-31", endDate: "2031-01-02",
  });
  assert.equal(res.statusCode, 200);
  const [{ calendarId, eventId, requestBody }] = patch.mock.calls[0].arguments;
  assert.equal(calendarId, "primary");
  assert.equal(eventId, "event");
  assert.equal(requestBody.summary, "Study break");
  assert.deepEqual(requestBody.start, { date: "2030-12-31" });
  assert.deepEqual(requestBody.end, { date: "2031-01-02" });
});

test("rejects invalid all-day edits without sending mixed dates and times to Google", async t => {
  const find = t.mock.method(GoogleToken, "findOne", async () => null);
  for (const body of [
    { startDate: "2030-01-01" },
    { endDate: "2030-01-02" },
    { startDate: "2030-02-29", endDate: "2030-03-02" },
    { startDate: "2030-03-01", endDate: "2030-03-01" },
    { startDate: "2030-03-02", endDate: "2030-03-01" },
    { startDate: "2030-03-01", endDate: "2030-03-02", endDateTime: "2030-03-02T09:00Z" },
  ]) {
    assert.equal((await run("updateSchedule", {}, body)).statusCode, 400);
  }
  assert.equal(find.mock.callCount(), 0);
});

test("timed Calendar writes keep their dateTime and time zone", async t => {
  t.mock.method(GoogleToken, "findOne", async () => ({ accessToken: "sample" }));
  const write = async ({ requestBody }) => ({ data: requestBody });
  t.mock.method(config.google, "calendar", () => ({ events: { patch: write, insert: write } }));
  const body = { title: "Meeting", startDateTime: "2031-02-02T10:00Z", endDateTime: "2031-02-02T11:00Z" };
  for (const action of ["createSchedule", "updateSchedule"]) {
    const res = await run(action, {}, body);
    assert.deepEqual(res.body.event.start, { dateTime: body.startDateTime, timeZone: "Asia/Kolkata" });
    assert.deepEqual(res.body.event.end, { dateTime: body.endDateTime, timeZone: "Asia/Kolkata" });
  }
});

test("returns every page for a past range, including pages after an empty page", async t => {
  t.mock.method(GoogleToken, "findOne", async () => ({ accessToken: "sample" }));
  const calls = [];
  const first = Array.from({ length: 50 }, (_, id) => ({ id }));
  const pages = [
    { items: first, nextPageToken: "second" },
    { items: [], nextPageToken: "third" },
    { items: [{ id: 50 }, { id: 51 }] },
  ];
  t.mock.method(config.google, "calendar", () => ({
    events: {
      list: async params => {
        calls.push(params);
        return { data: pages.shift() };
      },
    },
  }));
  const res = await run("getSchedule", {
    start: "2020-02-01T00:00:00+05:30", end: "2020-03-01T00:00:00+05:30",
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, [...first, { id: 50 }, { id: 51 }]);
  assert.deepEqual(calls.map(call => call.pageToken), [undefined, "second", "third"]);
  for (const call of calls) {
    assert.equal(call.calendarId, "primary");
    assert.equal(call.timeMin, "2020-01-31T18:30:00.000Z");
    assert.equal(call.timeMax, "2020-02-29T18:30:00.000Z");
    assert.equal(call.singleEvents, true);
    assert.equal(call.orderBy, "startTime");
  }
});

test("rejects incomplete, invalid, reversed and oversized ranges before contacting Google", async t => {
  const find = t.mock.method(GoogleToken, "findOne", async () => null);
  for (const query of [
    { start: "2026-01-01" },
    { start: "invalid", end: "2026-01-02" },
    { start: "2026-01-03", end: "2026-01-02" },
    { start: "2026-01-01", end: "2027-01-01" },
  ]) {
    assert.equal((await run("getSchedule", query)).statusCode, 400);
  }
  assert.equal(find.mock.callCount(), 0);
});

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
