// src/components/PayPalCheckout.jsx
// Uses @paypal/react-paypal-js to render PayPal buttons.
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import api from "../api/axios";
import toast from "react-hot-toast";

const PayPalCheckout = ({ amount, currency, description, onSuccess, onError }) => {
  const [{ isPending }] = usePayPalScriptReducer();

  // 1. Create order on our backend (which calls PayPal API)
  const createOrder = async () => {
    try {
      const { data } = await api.post("/payment/paypal/create", {
        amount,
        currency,
        description,
      });
      return data.orderId; // PayPal uses this to show the payment sheet
    } catch (err) {
      const msg = err.response?.data?.message || "Could not create PayPal order";
      toast.error(msg);
      onError?.(msg);
      throw err;
    }
  };

  // 2. Capture after buyer approves
  const onApprove = async (data) => {
    try {
      const { data: result } = await api.post("/payment/paypal/capture", {
        orderId: data.orderID,
      });

      if (result.status === "succeeded") {
        toast.success("PayPal payment successful! 🎉");
        onSuccess?.(result.transaction);
      } else {
        toast.error("Payment could not be completed");
        onError?.("Capture status: " + result.status);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Capture failed";
      toast.error(msg);
      onError?.(msg);
    }
  };

  const onErrorHandler = (err) => {
    console.error("PayPal error:", err);
    const msg = "PayPal encountered an error. Please try again.";
    toast.error(msg);
    onError?.(msg);
  };

  return (
    <div>
      {/* Test account hint */}
      <div
        style={{
          background: "rgba(0,112,243,0.08)",
          border: "1px solid rgba(0,112,243,0.2)",
          borderRadius: "var(--radius-sm)",
          padding: "10px 14px",
          fontSize: 12,
          color: "var(--c-text-2)",
          marginBottom: 18,
          lineHeight: 1.7,
        }}
      >
        <strong style={{ color: "#4c9fff" }}>🧪 Sandbox:</strong>
        &nbsp;Log in with your PayPal sandbox buyer account at developer.paypal.com
      </div>

      {isPending ? (
        <div className="flex-center" style={{ padding: "20px 0" }}>
          <span className="spinner" />
          <span style={{ marginLeft: 10, color: "var(--c-text-2)", fontSize: 13 }}>
            Loading PayPal…
          </span>
        </div>
      ) : (
        <PayPalButtons
          style={{
            layout: "vertical",
            color: "blue",
            shape: "rect",
            label: "pay",
            height: 44,
          }}
          createOrder={createOrder}
          onApprove={onApprove}
          onError={onErrorHandler}
          onCancel={() => toast("Payment cancelled", { icon: "ℹ️" })}
          forceReRender={[amount, currency]}
        />
      )}
    </div>
  );
};

export default PayPalCheckout;
