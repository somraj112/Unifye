const mongoose = require("mongoose");

// One in-progress consent per signed-in session. Starting again retires
// the previous attempt. TTL is for cleanup only, never for authorization.
const calendarConnectionSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // digest of the authenticated session
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  stateHash: { type: String, required: true, unique: true },
  codeChallenge: { type: String, required: true },
  ticketHash: String,
  code: String,
  expiresAt: { type: Date, required: true, expires: 0 },
});

module.exports = mongoose.model("CalendarConnection", calendarConnectionSchema);
