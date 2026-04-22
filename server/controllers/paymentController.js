// controllers/paymentController.js
const asyncHandler = require("express-async-handler");
const Stripe = require("stripe");
const { client: paypalClient, checkoutNodeJssdk } = require("../config/paypal");
const Transaction = require("../models/Transaction");

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// ── Helpers ────────────────────────────────────────────────

const validateAmount = (amount) => {
  const num = parseFloat(amount);
  if (isNaN(num) || num < 0.5) throw new Error("Amount must be at least $0.50");
  return Math.round(num * 100); // convert to cents
};

// ─────────────────────────────────────────────────────────
// STRIPE
// ─────────────────────────────────────────────────────────

/**
 * @route   POST /api/payment/stripe/intent
 * @desc    Create a PaymentIntent and return clientSecret to the frontend
 * @access  Private
 */
const createStripeIntent = asyncHandler(async (req, res) => {
  const { amount, currency = "usd", description = "" } = req.body;

  const amountInCents = validateAmount(amount);

  // Create PaymentIntent on Stripe
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: currency.toLowerCase(),
    description,
    metadata: { userId: req.user._id.toString(), userEmail: req.user.email },
    automatic_payment_methods: { enabled: true },
  });

  // Persist a PENDING transaction record immediately
  const transaction = await Transaction.create({
    userId: req.user._id,
    amount: parseFloat(amount),
    currency: currency.toUpperCase(),
    paymentMethod: "stripe",
    status: "pending",
    transactionId: paymentIntent.id,
    paymentIntentId: paymentIntent.id,
    description,
  });

  res.status(201).json({
    success: true,
    clientSecret: paymentIntent.client_secret,
    transactionId: transaction._id,
    paymentIntentId: paymentIntent.id,
  });
});

/**
 * @route   POST /api/payment/stripe/confirm
 * @desc    Called by the frontend after Stripe.js confirms payment
 *          Updates the transaction record to succeeded/failed
 * @access  Private
 */
const confirmStripePayment = asyncHandler(async (req, res) => {
  const { paymentIntentId } = req.body;

  if (!paymentIntentId) {
    res.status(400);
    throw new Error("paymentIntentId is required");
  }

  // Retrieve latest status from Stripe (source of truth)
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  const statusMap = {
    succeeded: "succeeded",
    payment_failed: "failed",
    canceled: "cancelled",
  };

  const newStatus = statusMap[paymentIntent.status] || "pending";

  const transaction = await Transaction.findOneAndUpdate(
    { transactionId: paymentIntentId, userId: req.user._id },
    {
      status: newStatus,
      ...(paymentIntent.status !== "succeeded" && {
        errorMessage: paymentIntent.last_payment_error?.message,
      }),
    },
    { new: true }
  );

  if (!transaction) {
    res.status(404);
    throw new Error("Transaction not found");
  }

  res.json({ success: true, status: newStatus, transaction });
});

// ─────────────────────────────────────────────────────────
// PAYPAL
// ─────────────────────────────────────────────────────────

/**
 * @route   POST /api/payment/paypal/create
 * @desc    Create a PayPal order and return orderId to the frontend
 * @access  Private
 */
const createPaypalOrder = asyncHandler(async (req, res) => {
  const { amount, currency = "USD", description = "" } = req.body;

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount < 0.5) {
    res.status(400);
    throw new Error("Amount must be at least $0.50");
  }

  const request = new checkoutNodeJssdk.orders.OrdersCreateRequest();
  request.prefer("return=representation");
  request.requestBody({
    intent: "CAPTURE",
    purchase_units: [
      {
        amount: {
          currency_code: currency.toUpperCase(),
          value: parsedAmount.toFixed(2),
        },
        description,
      },
    ],
    application_context: {
      brand_name: "MERN Payment App",
      user_action: "PAY_NOW",
    },
  });

  const order = await paypalClient().execute(request);

  // Persist PENDING transaction
  const transaction = await Transaction.create({
    userId: req.user._id,
    amount: parsedAmount,
    currency: currency.toUpperCase(),
    paymentMethod: "paypal",
    status: "pending",
    transactionId: order.result.id,
    paypalOrderId: order.result.id,
    description,
  });

  res.status(201).json({
    success: true,
    orderId: order.result.id,
    transactionId: transaction._id,
  });
});

/**
 * @route   POST /api/payment/paypal/capture
 * @desc    Capture an approved PayPal order (called after buyer approves)
 * @access  Private
 */
const capturePaypalOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    res.status(400);
    throw new Error("orderId is required");
  }

  const request = new checkoutNodeJssdk.orders.OrdersCaptureRequest(orderId);
  request.requestBody({});

  let captureResult;
  try {
    captureResult = await paypalClient().execute(request);
  } catch (err) {
    // Update transaction to failed
    await Transaction.findOneAndUpdate(
      { transactionId: orderId, userId: req.user._id },
      { status: "failed", errorMessage: err.message }
    );
    res.status(400);
    throw new Error(`PayPal capture failed: ${err.message}`);
  }

  const captureStatus = captureResult.result.status; // COMPLETED, etc.
  const newStatus = captureStatus === "COMPLETED" ? "succeeded" : "failed";

  const transaction = await Transaction.findOneAndUpdate(
    { transactionId: orderId, userId: req.user._id },
    { status: newStatus },
    { new: true }
  );

  res.json({ success: true, status: newStatus, transaction });
});

// ─────────────────────────────────────────────────────────
// TRANSACTIONS
// ─────────────────────────────────────────────────────────

/**
 * @route   GET /api/transactions
 * @desc    List all transactions for the authenticated user
 * @access  Private
 */
const getTransactions = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.method) filter.paymentMethod = req.query.method;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: transactions,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * @route   GET /api/transactions/:id
 * @desc    Get a single transaction (must belong to user)
 * @access  Private
 */
const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!transaction) {
    res.status(404);
    throw new Error("Transaction not found");
  }

  res.json({ success: true, data: transaction });
});

module.exports = {
  createStripeIntent,
  confirmStripePayment,
  createPaypalOrder,
  capturePaypalOrder,
  getTransactions,
  getTransactionById,
};
