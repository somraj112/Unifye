const { randomBytes, createHash } = require("node:crypto");
const { createOAuthClient } = require("../config/google");
const GoogleToken = require("../models/GoogleToken");
const CalendarConnection = require("../models/CalendarConnection");

const nonce = () => randomBytes(32).toString("base64url");
const digest = value => createHash("sha256").update(value).digest("base64url");
const isNonce = value => typeof value === "string" && /^[\w-]{43}$/.test(value);

exports.startConnection = async (userId, sessionHash) => {
  const client = createOAuthClient();
  const state = nonce();
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const url = client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
    prompt: "consent",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  await CalendarConnection.replaceOne({ _id: sessionHash }, {
    _id: sessionHash,
    userId,
    stateHash: digest(state),
    codeChallenge,
    expiresAt: new Date(Date.now() + 10 * 60_000),
  }, { upsert: true });
  return { url, codeVerifier };
};

// Google redirects the browser without the app's Authorization header.
// Only stage the code here. No Google grant changes until the tab returns.
exports.acceptCallback = async ({ state, code, error }) => {
  if (!isNonce(state)) return null;
  const pending = {
    stateHash: digest(state),
    expiresAt: { $gt: new Date() },
    ticketHash: { $exists: false },
  };
  if (error !== undefined || typeof code !== "string" || !code || code.length > 4096) {
    await CalendarConnection.deleteOne(pending);
    return null;
  }
  const ticket = nonce();
  const attempt = await CalendarConnection.findOneAndUpdate(pending, {
    $set: { ticketHash: digest(ticket), code },
  });
  return attempt ? ticket : null;
};

exports.finishConnection = async (userId, sessionHash, { ticket, codeVerifier }) => {
  if (!isNonce(ticket) || typeof codeVerifier !== "string" ||
      !/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier)) return false;

  // Atomically consume the ticket before contacting Google, even on retries.
  const attempt = await CalendarConnection.findOneAndDelete({
    _id: sessionHash,
    userId,
    expiresAt: { $gt: new Date() },
    ticketHash: digest(ticket),
    codeChallenge: digest(codeVerifier),
  });
  if (!attempt) return false;

  const { tokens } = await createOAuthClient().getToken({ code: attempt.code, codeVerifier });
  if (!tokens?.access_token) return false;
  await exports.saveTokens(attempt.userId, tokens);
  return true;
};

exports.saveTokens = async (userId, tokens) => {
  const fields = {
    accessToken: tokens.access_token,
    expiryDate: tokens.expiry_date,
  };
  // Google can omit the refresh token on a subsequent consent.
  if (tokens.refresh_token) fields.refreshToken = tokens.refresh_token;

  return GoogleToken.findOneAndUpdate(
    { userId },
    { $set: fields },
    { upsert: true, new: true }
  );
};

exports.getAuthorizedClient = async (userId) => {
  const token = await GoogleToken.findOne({ userId });
  if (!token) throw new Error("Google not connected", { cause: "GOOGLE_NOT_CONNECTED" });

  const expiry = token.expiryDate?.getTime();
  if (!token.refreshToken && (!token.accessToken || expiry <= Date.now())) {
    throw new Error("Google authorization expired", { cause: "GOOGLE_RECONNECT_REQUIRED" });
  }

  const client = createOAuthClient();
  client.setCredentials({
    access_token: token.accessToken,
    refresh_token: token.refreshToken,
    // Access-only grants can still be used until expiry, without eager refresh.
    expiry_date: token.refreshToken ? expiry : undefined,
  });

  const { res } = await client.getAccessToken();
  if (res) {
    // A concurrent reconnect must win over a refresh of the previous grant.
    await GoogleToken.updateOne(
      { _id: token._id, updatedAt: token.updatedAt },
      { $set: {
        accessToken: client.credentials.access_token,
        expiryDate: client.credentials.expiry_date,
      } }
    );
  }
  return client;
};
