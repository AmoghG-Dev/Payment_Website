// routes/paymentRoutes.js
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  createStripeIntent,
  confirmStripePayment,
  createPaypalOrder,
  capturePaypalOrder,
  getTransactions,
  getTransactionById,
} = require("../controllers/paymentController");

// ── Stripe ─────────────────────────────────────────────────
router.post("/stripe/intent", protect, createStripeIntent);
router.post("/stripe/confirm", protect, confirmStripePayment);

// ── PayPal ─────────────────────────────────────────────────
router.post("/paypal/create", protect, createPaypalOrder);
router.post("/paypal/capture", protect, capturePaypalOrder);

// ── Transactions ───────────────────────────────────────────
router.get("/transactions", protect, getTransactions);
router.get("/transactions/:id", protect, getTransactionById);

module.exports = router;
