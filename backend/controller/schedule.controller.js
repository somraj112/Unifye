const {
  createScheduleEvent,
  getScheduleEvents,
  updateScheduleEvent,
  deleteScheduleEvent,
} = require("../services/schedule.service");
const { createOAuthClient } = require("../config/google");
const { getAuthUrl, saveTokens } = require("../services/googleAuth.service");

function scheduleError(res, error, operation) {
  const status = error.response?.status;
  const googleError = error.response?.data?.error;
  const reason = googleError?.errors?.[0]?.reason;

  if (error.cause === "GOOGLE_CONFIG" || googleError === "invalid_client" ||
      googleError === "unauthorized_client" || reason === "accessNotConfigured") {
    return res.status(503).json({
      code: "GOOGLE_CONFIG",
      msg: "Google Calendar is not configured correctly. Contact your campus administrator.",
    });
  }

  const disconnected = error.cause === "GOOGLE_NOT_CONNECTED";
  const reconnect = error.cause === "GOOGLE_RECONNECT_REQUIRED" ||
    googleError === "invalid_grant" || status === 401 ||
    reason === "insufficientPermissions";

  if (disconnected || reconnect) {
    // Reading the schedule also reports whether the user needs to connect.
    // Writes must still fail if the event could not be saved.
    return res.status(operation === "fetch" ? 200 : 403).json({
      googleConnected: false,
      code: disconnected ? "GOOGLE_NOT_CONNECTED" : "GOOGLE_RECONNECT_REQUIRED",
      msg: "Google Calendar not connected",
    });
  }

  // Google API errors can contain request headers and refresh tokens.
  console.error("Schedule request failed", { operation, status, reason, code: error.code });
  if (status === 429 || ["rateLimitExceeded", "userRateLimitExceeded", "quotaExceeded"].includes(reason)) {
    return res.status(429).json({ msg: "Google Calendar is busy. Try again in a few minutes." });
  }
  if (status === 403) {
    return res.status(403).json({ msg: "Google Calendar denied this request. Check your calendar permissions." });
  }
  if (status === 404 || status === 410) {
    return res.status(404).json({ msg: "Calendar or event not found. Refresh your schedule." });
  }
  if (status === 400) {
    return res.status(400).json({ msg: "Google Calendar rejected the request. Check the event details." });
  }
  const unavailable = status >= 500 || ["ETIMEDOUT", "ENOTFOUND", "ECONNRESET", "EAI_AGAIN"].includes(error.code);
  return res.status(unavailable ? 503 : 500).json({ msg: "Could not " + operation + " schedule events. Try again." });
}

exports.connectGoogle = (req, res) => {
  try {
    res.json({ url: getAuthUrl(req.user._id) });
  } catch (error) {
    scheduleError(res, error, "connect");
  }
};

exports.googleCallback = async (req, res) => {
  const scheduleUrl = process.env.FRONTEND_URL + "/schedule";
  const { code, state } = req.query;
  if (!code || !state) return res.redirect(scheduleUrl + "?error=google_auth_failed");

  try {
    const { tokens } = await createOAuthClient().getToken(code);
    await saveTokens(state, tokens);
    res.redirect(scheduleUrl);
  } catch (error) {
    console.error("Google Calendar connection failed", { status: error.response?.status, code: error.code });
    res.redirect(scheduleUrl + "?error=google_auth_failed");
  }
};

exports.createSchedule = async (req, res) => {
  try {
    const event = await createScheduleEvent(req.user._id, req.body);
    res.status(201).json({ msg: "Scheduled", event });
  } catch (error) {
    scheduleError(res, error, "create");
  }
};

exports.getSchedule = async (req, res) => {
  try {
    const { start, end } = req.query ?? {};
    // Keep older clients working with a bounded window. Expanding every
    // occurrence of a repeating event without an end date can run forever.
    const day = 86_400_000;
    const now = Date.now();
    let from = now - 31 * day;
    let to = now + 31 * day;
    if (start !== undefined || end !== undefined) {
      from = typeof start === "string" ? Date.parse(start) : NaN;
      to = typeof end === "string" ? Date.parse(end) : NaN;
      if (!(from < to) || to - from > 62 * day) {
        return res.status(400).json({ msg: "Provide start and end dates up to 62 days apart." });
      }
    }
    const events = await getScheduleEvents(req.user._id, {
      timeMin: new Date(from).toISOString(),
      timeMax: new Date(to).toISOString(),
    });
    res.json(events);
  } catch (error) {
    scheduleError(res, error, "fetch");
  }
};

exports.updateSchedule = async (req, res) => {
  try {
    const event = await updateScheduleEvent(req.user._id, req.params.id, req.body);
    res.json({ msg: "Schedule updated", event });
  } catch (error) {
    scheduleError(res, error, "update");
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    await deleteScheduleEvent(req.user._id, req.params.id);
    res.json({ msg: "Schedule deleted" });
  } catch (error) {
    scheduleError(res, error, "delete");
  }
};
