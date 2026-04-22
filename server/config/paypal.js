// config/paypal.js  — PayPal SDK environment setup
const checkoutNodeJssdk = require("@paypal/checkout-server-sdk");

const environment = () => {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const mode = process.env.PAYPAL_MODE || "sandbox";

  if (mode === "live") {
    return new checkoutNodeJssdk.core.LiveEnvironment(clientId, clientSecret);
  }
  return new checkoutNodeJssdk.core.SandboxEnvironment(clientId, clientSecret);
};

const client = () => new checkoutNodeJssdk.core.PayPalHttpClient(environment());

module.exports = { client, checkoutNodeJssdk };
