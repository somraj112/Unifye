const { createOAuthClient } = require("../config/google");
const GoogleToken = require("../models/GoogleToken");

exports.getAuthUrl = (userId) => {
  return createOAuthClient().generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
    prompt: "consent",
    state: userId.toString(),
  });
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
