// src/pages/Dashboard.jsx
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useTransactions from "../hooks/useTransactions";
import Navbar from "../components/Navbar";

// ── Helpers ────────────────────────────────────────────────
const formatAmount = (amount, currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(amount);

const formatDate = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

const StatusBadge = ({ status }) => {
  const map = {
    succeeded: "badge-success",
    failed:    "badge-error",
    pending:   "badge-pending",
    refunded:  "badge-warning",
    cancelled: "badge-pending",
  };
  return (
    <span className={`badge ${map[status] || "badge-pending"}`}>
      {status}
    </span>
  );
};

const MethodBadge = ({ method }) => (
  <span className={`method-badge method-${method}`}>
    {method === "stripe" ? "⚡ Stripe" : "🅿 PayPal"}
  </span>
);

// ── Stats derived from transactions ───────────────────────
const computeStats = (transactions) => {
  const succeeded = transactions.filter((t) => t.status === "succeeded");
  const total     = succeeded.reduce((sum, t) => sum + t.amount, 0);
  const stripe    = succeeded.filter((t) => t.paymentMethod === "stripe").length;
  const paypal    = succeeded.filter((t) => t.paymentMethod === "paypal").length;
  return { total, count: succeeded.length, stripe, paypal };
};

// ── Component ──────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuth();
  const { transactions, loading, error, refetch } = useTransactions();

  const stats = computeStats(transactions);

  return (
    <div className="page-wrapper">
      <Navbar />

      <main className="dashboard-page">
        <div className="container">
          {/* Page header */}
          <div className="page-header">
            <h1 className="page-title">
              Good {getGreeting()},{" "}
              <span className="text-accent">{user?.name?.split(" ")[0]}</span> 👋
            </h1>
            <p className="page-subtitle">
              Here's an overview of your payment activity
            </p>
          </div>

          {/* Stats grid */}
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-icon">💰</span>
              <p className="stat-label">Total Revenue</p>
              <p className="stat-value">{formatAmount(stats.total, "USD")}</p>
            </div>
            <div className="stat-card">
              <span className="stat-icon">✅</span>
              <p className="stat-label">Successful</p>
              <p className="stat-value">{stats.count}</p>
            </div>
            <div className="stat-card">
              <span className="stat-icon">⚡</span>
              <p className="stat-label">Via Stripe</p>
              <p className="stat-value">{stats.stripe}</p>
            </div>
            <div className="stat-card">
              <span className="stat-icon">🅿</span>
              <p className="stat-label">Via PayPal</p>
              <p className="stat-value">{stats.paypal}</p>
            </div>
          </div>

          {/* Transactions table */}
          <div className="table-wrapper">
            <div className="table-header">
              <h2 className="table-title">Recent Transactions</h2>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: "6px 14px" }}
                  onClick={() => refetch()}
                  disabled={loading}
                >
                  {loading ? <span className="spinner" style={{ width: 12, height: 12 }} /> : "↺ Refresh"}
                </button>
                <Link to="/payment" className="btn btn-primary" style={{ fontSize: 12, padding: "6px 14px" }}>
                  + New Payment
                </Link>
              </div>
            </div>

            {/* Error state */}
            {error && (
              <div className="alert alert-error" style={{ margin: "16px 20px" }}>
                <span>⚠️</span> {error}
              </div>
            )}

            {/* Loading skeletons */}
            {loading && !transactions.length ? (
              <div style={{ padding: "16px 20px" }}>
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="skeleton"
                    style={{ height: 44, marginBottom: 10, animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">💳</div>
                <p style={{ fontSize: 15, color: "var(--c-text-2)", marginBottom: 14 }}>
                  No transactions yet
                </p>
                <Link to="/payment" className="btn btn-primary">
                  Make your first payment
                </Link>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Description</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td>
                          <span className="tx-id">
                            {tx.transactionId.slice(0, 24)}…
                          </span>
                        </td>
                        <td>
                          <span className="tx-amount">
                            {formatAmount(tx.amount, tx.currency)}
                          </span>
                        </td>
                        <td>
                          <MethodBadge method={tx.paymentMethod} />
                        </td>
                        <td>
                          <StatusBadge status={tx.status} />
                        </td>
                        <td style={{ maxWidth: 180, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {tx.description || <span className="text-dim">—</span>}
                        </td>
                        <td style={{ whiteSpace: "nowrap", fontSize: 12 }}>
                          {formatDate(tx.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
};

export default Dashboard;
