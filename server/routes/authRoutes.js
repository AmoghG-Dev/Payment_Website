// routes/authRoutes.js
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  register,
  login,
  refreshTokens,
  logout,
  getMe,
} = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refreshTokens);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

module.exports = router;
