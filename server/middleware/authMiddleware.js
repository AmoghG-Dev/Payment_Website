// middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * protect  —  Verifies Bearer access token on each request.
 * Attaches `req.user` (sans password) when valid.
 */
const protect = async (req, res, next) => {
  let token;

  // 1. Pull token from Authorization header OR httpOnly cookie
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Not authorised — no token" });
  }

  try {
    // 2. Verify signature + expiry
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // 3. Ensure user still exists in DB
    const user = await User.findById(decoded.id).select("-password -refreshToken");
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User belonging to this token no longer exists" });
    }

    req.user = user;
    next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Token expired — please refresh"
        : "Invalid token";
    return res.status(401).json({ success: false, message });
  }
};

/**
 * authorise  —  Role-based access control.
 * Usage: authorise('admin')
 */
const authorise = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user.role}' is not authorised to access this route`,
    });
  }
  next();
};

module.exports = { protect, authorise };
