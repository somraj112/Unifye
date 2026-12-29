const jwt = require("jsonwebtoken");
const { createHash } = require("node:crypto");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  try {
    // Tabs share cookies. An explicit account choice must take precedence.
    const header = req.headers.authorization;
    const token = header === undefined
      ? req.cookies?.token
      : /^Bearer\s+(\S+)$/i.exec(header)?.[1];

    if (!token) {
      return res.status(401).json({
        msg: "Not authorized, token missing",
      });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        msg: "Not authorized, user not found",
      });
    }
    req.user = user;
    req.sessionHash = createHash("sha256").update(token).digest("base64url");
    next();
  } catch (err) {
    return res.status(401).json({
      msg: "Not authorized, token invalid",
      err: err.message,
    });
  }
};

module.exports = authMiddleware;
