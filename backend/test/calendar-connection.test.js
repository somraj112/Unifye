const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Types } = require("mongoose");
const { createHash } = require("node:crypto");
const Connection = require("../models/CalendarConnection");
const GoogleToken = require("../models/GoogleToken");
const config = require("../config/google");

Object.assign(process.env, {
  GOOGLE_CLIENT_ID: "test",
  GOOGLE_CLIENT_SECRET: "test",
  GOOGLE_REDIRECT_URI: "http://localhost/auth/google/callback",
  FRONTEND_URL: "http://localhost:5173",
});
const createClient = config.createOAuthClient;
let exchange;
config.createOAuthClient = () => {
  const client = createClient();
  client.transporter.request = options => exchange(options);
  return client;
};
const { connectGoogle, googleCallback, completeGoogle } = require("../controller/schedule.controller");

const login = { user: { _id: new Types.ObjectId() }, sessionHash: "session-a" };
const schedule = process.env.FRONTEND_URL + "/schedule";
const failure = schedule + "?error=google_auth_failed";

async function request(handler, req) {
  const res = {
    statusCode: 200,
    set() {},
    status(status) { this.statusCode = status; return this; },
    json(body) { this.body = body; },
    redirect(url) { this.url = url; },
  };
  await handler(req, res);
  return res;
}

// Exercise real Mongoose casting and Google's PKCE client, replacing only I/O.
function fixture(t) {
  const db = Connection.collection;
  let row;
  function matches(filter) {
    return row && Object.entries(filter).every(([key, expected]) => {
      if (expected.$gt) return row[key] > expected.$gt;
      if ('$exists' in Object(expected)) return (key in row) === expected.$exists;
      return String(row[key]) === String(expected);
    });
  }
  t.mock.method(db, "replaceOne", async (_, doc) => {
    row = doc;
    return { acknowledged: true };
  });
  t.mock.method(db, "findOneAndUpdate", async (filter, update) => {
    if (!matches(filter)) return null;
    const old = row;
    row = { ...row, ...update.$set };
    return old;
  });
  t.mock.method(db, "findOneAndDelete", async filter => {
    if (!matches(filter)) return null;
    const old = row;
    row = null;
    return old;
  });
  t.mock.method(db, "deleteOne", async filter => {
    if (matches(filter)) row = null;
    return { acknowledged: true };
  });
  const save = t.mock.method(GoogleToken, "findOneAndUpdate", async () => {});
  exchange = t.mock.fn(async () => ({ data: { access_token: "sample" } }));
  return { save, expire: () => { row.expiresAt = new Date(0); } };
}

async function begin() {
  const { body } = await request(connectGoogle, login);
  const params = new URL(body.url).searchParams;
  const state = params.get("state");
  assert.match(state, /^[\w-]{43}$/);
  assert.equal(params.get("code_challenge_method"), "S256");
  assert.equal(params.get("code_challenge"), createHash("sha256").update(body.codeVerifier).digest("base64url"));
  assert.ok(!body.url.includes(body.codeVerifier));
  return { state, codeVerifier: body.codeVerifier };
}

async function callback(state, code = "sample-code") {
  return (await request(googleCallback, { query: { state, code } })).url;
}

async function authorize() {
  const { state, codeVerifier } = await begin();
  const url = await callback(state);
  assert.ok(url.startsWith(schedule + "#calendarTicket="));
  assert.ok(!url.includes("sample-code"));
  const ticket = new URLSearchParams(new URL(url).hash.slice(1)).get("calendarTicket");
  return { state, body: { ticket, codeVerifier } };
}

test("only the initiating account, session and tab can complete consent, exactly once", async t => {
  const { save } = fixture(t);
  const { state, body } = await authorize();
  assert.equal(await callback(state), failure);
  for (const req of [
    { ...login, body, user: { _id: new Types.ObjectId() } },
    { ...login, body, sessionHash: "session-b" },
    { ...login, body: { ...body, ticket: "x".repeat(43) } },
    { ...login, body: { ...body, codeVerifier: "x".repeat(128) } },
    { ...login, body: { ticket: body.ticket } },
  ]) {
    assert.equal((await request(completeGoogle, req)).statusCode, 400);
  }
  assert.equal(exchange.mock.callCount(), 0);
  assert.equal(save.mock.callCount(), 0);
  const results = await Promise.all([1, 2].map(() => request(completeGoogle, { ...login, body })));
  assert.deepEqual(results.map(r => r.statusCode).sort(), [200, 400]);
  assert.equal(exchange.mock.callCount(), 1);
  const { data } = exchange.mock.calls[0].arguments[0];
  assert.equal(data.get("code_verifier"), body.codeVerifier);
  assert.equal(data.get("code"), "sample-code");
  assert.equal(save.mock.callCount(), 1);
  assert.deepEqual(save.mock.calls[0].arguments[0], { userId: login.user._id });
});

test("missing, mismatched, superseded and expired state never authorize a calendar", async t => {
  const { save, expire } = fixture(t);
  const first = await begin();
  const second = await begin();
  assert.notEqual(first.state, second.state);
  for (const state of [undefined, login.user._id.toString(), [second.state], first.state, "x".repeat(43)]) {
    assert.equal(await callback(state), failure);
  }
  expire();
  assert.equal(await callback(second.state), failure);
  assert.equal(exchange.mock.callCount(), 0);
  assert.equal(save.mock.callCount(), 0);
});

test("declining consent invalidates state and a staged code also expires before TTL cleanup", async t => {
  const { expire, save } = fixture(t);
  const { state } = await begin();
  const denied = await request(googleCallback, { query: { error: "access_denied", state } });
  assert.equal(denied.url, failure);
  assert.equal(await callback(state), failure);
  const { body } = await authorize();
  expire();
  assert.equal((await request(completeGoogle, { ...login, body })).statusCode, 400);
  assert.equal(exchange.mock.callCount(), 0);
  assert.equal(save.mock.callCount(), 0);
});

test("an unsuccessful exchange leaves the existing grant intact and consumes the ticket", async t => {
  const { save } = fixture(t);
  const { body } = await authorize();
  exchange.mock.mockImplementation(async () => ({ data: {} }));
  assert.equal((await request(completeGoogle, { ...login, body })).statusCode, 400);
  assert.equal((await request(completeGoogle, { ...login, body })).statusCode, 400);
  assert.equal(exchange.mock.callCount(), 1);
  assert.equal(save.mock.callCount(), 0);
});
