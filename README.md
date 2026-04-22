# Payment_Website
=======
# PayFlow — MERN Payment Application

A **production-ready** full-stack payment application built with the MERN stack, featuring JWT authentication (access + refresh tokens), Stripe card payments, and PayPal integration.

---

## 📁 Project Structure

```
mern-payment-app/
├── server/                         # Express API
│   ├── config/
│   │   ├── db.js                   # MongoDB connection
│   │   └── paypal.js               # PayPal SDK setup
│   ├── controllers/
│   │   ├── authController.js       # register / login / refresh / logout / me
│   │   └── paymentController.js    # Stripe intent/confirm, PayPal create/capture, transactions
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT protect + RBAC authorise
│   │   └── errorMiddleware.js      # Global error handler + 404
│   ├── models/
│   │   ├── User.js                 # Mongoose user schema
│   │   └── Transaction.js          # Mongoose transaction schema
│   ├── routes/
│   │   ├── authRoutes.js           # /api/auth/*
│   │   └── paymentRoutes.js        # /api/payment/*
│   ├── server.js                   # Express app entry point
│   ├── .env.example                # Required environment variables
│   └── package.json
│
└── client/                         # React (Vite) app
    ├── src/
    │   ├── api/
    │   │   └── axios.js            # Axios instance + auth interceptors
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── PrivateRoute.jsx
    │   │   ├── StripeCheckout.jsx  # Stripe CardElement + payment flow
    │   │   └── PayPalCheckout.jsx  # PayPal Buttons + capture flow
    │   ├── context/
    │   │   └── AuthContext.jsx     # Global auth state (Context API)
    │   ├── hooks/
    │   │   └── useTransactions.js  # Paginated transactions fetcher
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx       # Stats + transactions table
    │   │   └── Payment.jsx         # Stripe / PayPal checkout page
    │   ├── App.jsx                 # Router + protected routes
    │   ├── main.jsx
    │   └── index.css               # Full design system
    ├── index.html
    ├── vite.config.js
    ├── .env.example
    └── package.json
```

---

## ✅ API Endpoints

| Method | Route                          | Auth     | Description                        |
|--------|--------------------------------|----------|------------------------------------|
| POST   | `/api/auth/register`           | Public   | Register new user                  |
| POST   | `/api/auth/login`              | Public   | Login, receive tokens              |
| POST   | `/api/auth/refresh`            | Cookie   | Refresh access token               |
| POST   | `/api/auth/logout`             | Private  | Invalidate refresh token           |
| GET    | `/api/auth/me`                 | Private  | Get current user                   |
| POST   | `/api/payment/stripe/intent`   | Private  | Create Stripe PaymentIntent        |
| POST   | `/api/payment/stripe/confirm`  | Private  | Confirm & update transaction       |
| POST   | `/api/payment/paypal/create`   | Private  | Create PayPal order                |
| POST   | `/api/payment/paypal/capture`  | Private  | Capture approved PayPal order      |
| GET    | `/api/payment/transactions`    | Private  | List user transactions (paginated) |
| GET    | `/api/payment/transactions/:id`| Private  | Get single transaction             |

---

## ⚡ Quick Setup

### Prerequisites
- Node.js **v18+**
- MongoDB (local or [MongoDB Atlas](https://cloud.mongodb.com))
- Stripe account → [dashboard.stripe.com](https://dashboard.stripe.com)
- PayPal Developer account → [developer.paypal.com](https://developer.paypal.com)

---

### 1. Clone & Install

```bash
git clone <your-repo>
cd mern-payment-app

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

---

### 2. Configure Environment Variables

**Server** (`server/.env`):
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/mern_payment_app

JWT_ACCESS_SECRET=change_me_access_secret_32chars_min
JWT_REFRESH_SECRET=change_me_refresh_secret_32chars_min
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

STRIPE_SECRET_KEY=your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=your_webhook_secret_here

PAYPAL_CLIENT_ID=AXxxxxxxxxxxxxxxxxxxxxxxxxxxx
PAYPAL_CLIENT_SECRET=EKxxxxxxxxxxxxxxxxxxxxxxxxxxx
PAYPAL_MODE=sandbox

CLIENT_URL=http://localhost:5173
```

**Client** (`client/.env`):
```env
VITE_STRIPE_PUBLISHABLE_KEY=your_vite_stripe_secret_key_here
VITE_PAYPAL_CLIENT_ID=AXxxxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_API_URL=http://localhost:5000
```

---

### 3. Run Locally

Open two terminals:

```bash
# Terminal 1 — Backend
cd server
npm run dev
# → Server running on http://localhost:5000

# Terminal 2 — Frontend
cd client
npm run dev
# → App running on http://localhost:5173
```

---

## 💳 Testing Payments

### Stripe Test Cards

| Scenario           | Card Number          | Exp    | CVC |
|--------------------|----------------------|--------|-----|
| ✅ Success          | `4242 4242 4242 4242` | Any future | Any 3 digits |
| ❌ Declined         | `4000 0000 0000 0002` | Any future | Any |
| 🔐 Requires 3DS    | `4000 0025 0000 3155` | Any future | Any |
| 💳 Insufficient funds | `4000 0000 0000 9995` | Any future | Any |

**How to get Stripe keys:**
1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Navigate to **Developers → API Keys**
3. Copy your Stripe API keys from the dashboard

---

### PayPal Sandbox Testing

**How to get PayPal sandbox credentials:**
1. Go to [developer.paypal.com](https://developer.paypal.com)
2. Navigate to **Apps & Credentials** → Create App
3. Copy **Client ID** and **Secret** from the Sandbox section
4. Navigate to **Sandbox → Accounts** to find your test buyer/seller accounts

**How to test:**
1. Click the **PayPal** tab on the Payment page
2. Enter an amount (e.g. `10.00`)
3. Click the PayPal button
4. Log in with your **sandbox buyer** email/password
5. Approve the payment

---

## 🔐 Authentication Flow

```
Register/Login
    │
    ▼
Backend issues:
  ├── accessToken (15m)   → returned in JSON body → stored in localStorage
  └── refreshToken (7d)   → stored in httpOnly cookie

Every API request:
  → Authorization: Bearer <accessToken>

On 401 (expired):
  → Axios interceptor auto-calls POST /api/auth/refresh
  → New accessToken stored, original request retried

Logout:
  → Clears DB refresh token + clears cookie + clears localStorage
```

---

## 🏗️ Payment Architecture

### Stripe Flow
```
Client           Backend           Stripe
  │                │                  │
  ├─ POST /stripe/intent ────────────►│ Create PaymentIntent
  │◄────────── clientSecret ──────────┤
  │                │                  │
  ├─ stripe.confirmCardPayment() ────►│ Process card
  │◄────── paymentIntent.status ──────┤
  │                │                  │
  ├─ POST /stripe/confirm ───────────►│ (verify status)
  │◄── transaction updated ───────────┤
```

### PayPal Flow
```
Client           Backend           PayPal
  │                │                  │
  ├─ POST /paypal/create ────────────►│ Create Order
  │◄──────── orderId ─────────────────┤
  │                │                  │
  ├─ PayPal button (buyer approves) ─►│ Buyer logs in + approves
  │                │                  │
  ├─ POST /paypal/capture ───────────►│ Capture payment
  │◄── transaction updated ───────────┤
```

---

## 🛡️ Security Features

- **Helmet.js** — HTTP security headers
- **Rate limiting** — 20 req/15min on auth, 100 req/15min on API
- **bcrypt** (12 rounds) — Password hashing
- **httpOnly cookies** — Refresh tokens unreachable from JS
- **JWT short expiry** — Access tokens expire in 15 minutes
- **Refresh token rotation** — New token issued on every refresh; reuse detection
- **Input validation** — Both client-side and Mongoose schema level
- **CORS** — Restricted to CLIENT_URL origin
- **Environment variables** — No secrets in codebase

---

## 🗄️ Database Models

### User
```
name         String  (2–60 chars)
email        String  (unique, indexed, lowercase)
password     String  (bcrypt, 12 rounds, select: false)
refreshToken String  (select: false)
role         Enum    ['user', 'admin']
createdAt    Date
updatedAt    Date
```

### Transaction
```
userId          ObjectId  (ref: User, indexed)
amount          Number    (min: 0.5)
currency        Enum      [USD, EUR, GBP, INR, CAD, AUD]
paymentMethod   Enum      ['stripe', 'paypal']
status          Enum      ['pending','succeeded','failed','refunded','cancelled']
transactionId   String    (unique — Stripe PI id or PayPal order id)
paymentIntentId String    (Stripe)
paypalOrderId   String    (PayPal)
description     String
errorMessage    String    (on failure)
createdAt       Date
updatedAt       Date
```

---

## 📦 Dependencies

### Backend
| Package | Purpose |
|---------|---------|
| express | Web framework |
| mongoose | MongoDB ODM |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT issuance & verification |
| stripe | Stripe Node.js SDK |
| @paypal/checkout-server-sdk | PayPal Orders API |
| cors | Cross-origin resource sharing |
| helmet | HTTP security headers |
| express-rate-limit | Brute-force protection |
| dotenv | Environment variable loading |
| cookie-parser | httpOnly cookie reading |

### Frontend
| Package | Purpose |
|---------|---------|
| react / react-dom | UI library |
| react-router-dom v6 | Client-side routing |
| axios | HTTP client |
| @stripe/stripe-js + react-stripe-js | Stripe Elements |
| @paypal/react-paypal-js | PayPal Smart Buttons |
| react-hot-toast | Toast notifications |
| vite | Build tool |

---

## 🚀 Production Deployment

### Backend (e.g. Railway / Render / Heroku)
1. Set `NODE_ENV=production` and all env vars in the platform dashboard
2. `npm start` runs `node server.js`

### Frontend (e.g. Vercel / Netlify)
1. Set `VITE_API_URL` to your deployed backend URL
2. Build command: `npm run build`
3. Output directory: `dist`

### MongoDB
Use [MongoDB Atlas](https://cloud.mongodb.com) free tier — update `MONGO_URI` to your Atlas connection string.

---

## 🤝 Sample Test Credentials

After running the app, **register a new account** via the UI. Or use these after registering manually:

```
Email:    test@payflow.dev
Password: password123
```
