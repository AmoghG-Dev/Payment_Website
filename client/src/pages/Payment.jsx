// src/pages/Payment.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { PayPalScriptProvider } from "@paypal/react-paypal-js";
import Navbar from "../components/Navbar";
import StripeCheckout from "../components/StripeCheckout";
import PayPalCheckout from "../components/PayPalCheckout";

// Initialise Stripe outside component to avoid re-renders
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder");

const STRIPE_APPEARANCE = {
  theme: "night",
  variables: {
    colorPrimary: "#6c5ce7",
    colorBackground: "#1a1a24",
    colorText: "#f0f0f8",
    colorDanger: "#d63031",
    fontFamily: "'DM Sans', sans-serif",
    borderRadius: "6px",
  },
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"];

const Payment = () => {
  const navigate = useNavigate();

  const [method,      setMethod]      = useState("stripe");   // 'stripe' | 'paypal'
  const [amount,      setAmount]      = useState("");
  const [currency,    setCurrency]    = useState("USD");
  const [description, setDescription] = useState("");
  const [amountErr,   setAmountErr]   = useState("");
  const [success,     setSuccess]     = useState(null);       // transaction object on success

  // ── Validate amount before rendering checkout ─────────────
  const parsedAmount = parseFloat(amount);
  const isValidAmount = !isNaN(parsedAmount) && parsedAmount >= 0.5;

  const handleAmountChange = (e) => {
    setAmount(e.target.value);
    const v = parseFloat(e.target.value);
    if (isNaN(v) || v < 0.5) setAmountErr("Minimum amount is $0.50");
    else                      setAmountErr("");
  };

  const handleSuccess = (transaction) => {
    setSuccess(transaction);
  };

  // ── Success screen ─────────────────────────────────────────
  if (success) {
    return (
      <div className="page-wrapper">
        <Navbar />
        <main className="payment-page">
          <div className="container" style={{ maxWidth: 560 }}>
            <div className="card">
              <div className="success-container">
                <div className="success-icon">✅</div>
                <h2 className="success-title">Payment Successful!</h2>
                <p style={{ color: "var(--c-text-2)", marginBottom: 24, fontSize: 14 }}>
                  Your transaction has been recorded.
                </p>

                {/* Receipt-style summary */}
                <div
                  style={{
                    background: "var(--c-surface-2)",
                    borderRadius: "var(--radius-md)",
                    padding: "16px 20px",
                    textAlign: "left",
                    marginBottom: 24,
                  }}
                >
                  {[
                    ["Amount", `${success.currency} ${parseFloat(success.amount).toFixed(2)}`],
                    ["Method",  success.paymentMethod === "stripe" ? "⚡ Stripe" : "🅿 PayPal"],
                    ["Status",  "✅ Succeeded"],
                    ["Ref",     success.transactionId?.slice(0, 28) + "…"],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13,
                        padding: "6px 0",
                        borderBottom: "1px solid var(--c-border)",
                        color: "var(--c-text-2)",
                      }}
                    >
                      <span style={{ color: "var(--c-text-3)" }}>{label}</span>
                      <span style={{ color: "var(--c-text-1)", fontWeight: 500 }}>{val}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", gap: 12 }}>
                  <button
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => { setSuccess(null); setAmount(""); setDescription(""); }}
                  >
                    New Payment
                  </button>
                  <Link to="/dashboard" className="btn btn-primary" style={{ flex: 1 }}>
                    View Dashboard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Main payment form ──────────────────────────────────────
  return (
    <div className="page-wrapper">
      <Navbar />

      <main className="payment-page">
        <div className="container">
          <div className="page-header">
            <h1 className="page-title">Make a Payment</h1>
            <p className="page-subtitle">
              Securely pay via Stripe or PayPal. Test mode is active.
            </p>
          </div>

          <div className="payment-grid">
            {/* ── Left panel: form + checkout ── */}
            <div>
              {/* Amount + currency + description */}
              <div className="card" style={{ marginBottom: 20 }}>
                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 14,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "var(--c-text-3)",
                    marginBottom: 18,
                  }}
                >
                  Payment Details
                </h3>

                {/* Amount + currency row */}
                <div style={{ display: "flex", gap: 12 }}>
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label className="form-label" htmlFor="amount">Amount</label>
                    <input
                      id="amount"
                      type="number"
                      min="0.50"
                      step="0.01"
                      className={`form-input${amountErr ? " error" : ""}`}
                      placeholder="0.00"
                      value={amount}
                      onChange={handleAmountChange}
                    />
                    {amountErr && <p className="form-error">{amountErr}</p>}
                  </div>

                  <div className="form-group" style={{ width: 110, marginBottom: 0 }}>
                    <label className="form-label" htmlFor="currency">Currency</label>
                    <select
                      id="currency"
                      className="form-input"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <label className="form-label" htmlFor="description">
                    Description{" "}
                    <span style={{ color: "var(--c-text-3)", fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>
                      (optional)
                    </span>
                  </label>
                  <input
                    id="description"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Invoice #1042, Product purchase…"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={120}
                  />
                </div>
              </div>

              {/* Payment method tabs */}
              <div className="card">
                <div className="payment-method-tabs">
                  <button
                    type="button"
                    className={`method-tab${method === "stripe" ? " active" : ""}`}
                    onClick={() => setMethod("stripe")}
                  >
                    ⚡ Stripe
                  </button>
                  <button
                    type="button"
                    className={`method-tab${method === "paypal" ? " active" : ""}`}
                    onClick={() => setMethod("paypal")}
                  >
                    🅿 PayPal
                  </button>
                </div>

                {/* Only show checkout if amount is valid */}
                {!isValidAmount ? (
                  <div
                    style={{
                      padding: "28px",
                      textAlign: "center",
                      color: "var(--c-text-3)",
                      fontSize: 13,
                      border: "1px dashed var(--c-border)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    Enter an amount above to continue
                  </div>
                ) : method === "stripe" ? (
                  <Elements
                    stripe={stripePromise}
                    options={{ appearance: STRIPE_APPEARANCE }}
                  >
                    <StripeCheckout
                      amount={parsedAmount}
                      currency={currency.toLowerCase()}
                      description={description}
                      onSuccess={handleSuccess}
                    />
                  </Elements>
                ) : (
                  <PayPalScriptProvider
                    options={{
                      "client-id": import.meta.env.VITE_PAYPAL_CLIENT_ID || "test",
                      currency: currency,
                      intent: "capture",
                    }}
                  >
                    <PayPalCheckout
                      amount={parsedAmount}
                      currency={currency}
                      description={description}
                      onSuccess={handleSuccess}
                      onError={(msg) => console.error("PayPal error:", msg)}
                    />
                  </PayPalScriptProvider>
                )}
              </div>
            </div>

            {/* ── Right panel: order summary ── */}
            <div className="order-summary">
              <p className="summary-title">Order Summary</p>

              <div className="summary-row">
                <span>Description</span>
                <span style={{ color: "var(--c-text-1)" }}>
                  {description || "—"}
                </span>
              </div>
              <div className="summary-row">
                <span>Currency</span>
                <span style={{ color: "var(--c-text-1)" }}>{currency}</span>
              </div>
              <div className="summary-row">
                <span>Method</span>
                <span style={{ color: "var(--c-text-1)", textTransform: "capitalize" }}>
                  {method}
                </span>
              </div>

              <div className="summary-total">
                <span>Total</span>
                <span className="text-accent">
                  {isValidAmount
                    ? new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency,
                      }).format(parsedAmount)
                    : "—"}
                </span>
              </div>

              {/* Security badges */}
              <div
                style={{
                  marginTop: 24,
                  paddingTop: 18,
                  borderTop: "1px solid var(--c-border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                {[
                  ["🔒", "256-bit SSL encryption"],
                  ["🛡️", "PCI-DSS compliant"],
                  ["↺",  "Secure token handling"],
                ].map(([icon, text]) => (
                  <div
                    key={text}
                    style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--c-text-3)" }}
                  >
                    <span>{icon}</span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Payment;
