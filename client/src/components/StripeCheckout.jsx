// src/components/StripeCheckout.jsx
// Renders Stripe's CardElement and handles the full payment flow.
import { useState } from "react";
import {
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import api from "../api/axios";
import toast from "react-hot-toast";

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: "#f0f0f8",
      fontFamily: "'DM Sans', sans-serif",
      fontSize: "14px",
      fontSmoothing: "antialiased",
      "::placeholder": { color: "#55556a" },
      iconColor: "#6c5ce7",
    },
    invalid: {
      color: "#d63031",
      iconColor: "#d63031",
    },
  },
};

const StripeCheckout = ({ amount, currency, description, onSuccess }) => {
  const stripe   = useStripe();
  const elements = useElements();

  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [focused,  setFocused]  = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Create PaymentIntent on our backend
      const { data } = await api.post("/payment/stripe/intent", {
        amount,
        currency,
        description,
      });

      const { clientSecret, paymentIntentId } = data;

      // 2. Confirm the card payment with Stripe.js
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: {
            card: elements.getElement(CardElement),
          },
        }
      );

      if (stripeError) {
        setError(stripeError.message);
        // Notify our backend of the failure
        await api.post("/payment/stripe/confirm", { paymentIntentId });
        return;
      }

      if (paymentIntent.status === "succeeded") {
        // 3. Tell our backend to update the transaction record
        const { data: confirmation } = await api.post("/payment/stripe/confirm", {
          paymentIntentId,
        });
        toast.success("Payment successful! 🎉");
        onSuccess?.(confirmation.transaction);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Payment failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Card number / expiry / CVC */}
      <div className="form-group">
        <label className="form-label">Card details</label>
        <div
          className={`stripe-card-element${focused ? " focused" : ""}`}
          style={{ cursor: "text" }}
        >
          <CardElement
            options={CARD_ELEMENT_OPTIONS}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              if (e.error) setError(e.error.message);
              else setError(null);
            }}
          />
        </div>
        {error && <p className="form-error">{error}</p>}
      </div>

      {/* Test card hint */}
      <div
        style={{
          background: "rgba(108,92,231,0.08)",
          border: "1px solid rgba(108,92,231,0.2)",
          borderRadius: "var(--radius-sm)",
          padding: "10px 14px",
          fontSize: 12,
          color: "var(--c-text-2)",
          marginBottom: 18,
          lineHeight: 1.7,
        }}
      >
        <strong style={{ color: "var(--c-accent-2)" }}>🧪 Test card:</strong>
        &nbsp;4242 4242 4242 4242 · Any future expiry · Any 3-digit CVC
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-full btn-lg"
        disabled={!stripe || loading}
      >
        {loading ? (
          <>
            <span className="spinner" />
            Processing…
          </>
        ) : (
          `Pay ${currency.toUpperCase()} ${parseFloat(amount).toFixed(2)}`
        )}
      </button>
    </form>
  );
};

export default StripeCheckout;
