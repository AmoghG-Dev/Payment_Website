// models/Transaction.js
const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.5, "Minimum amount is $0.50"],
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      default: "USD",
      enum: ["USD", "EUR", "GBP", "INR", "CAD", "AUD"],
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["stripe", "paypal"],
    },
    status: {
      type: String,
      required: true,
      enum: ["pending", "succeeded", "failed", "refunded", "cancelled"],
      default: "pending",
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    // Stripe-specific
    paymentIntentId: { type: String },
    // PayPal-specific
    paypalOrderId: { type: String },
    // Metadata
    description: { type: String, default: "" },
    metadata: { type: Map, of: String },
    // Error details for failed transactions
    errorMessage: { type: String },
  },
  { timestamps: true }
);

// Index for fast user-based lookups, sorted by newest
transactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);
