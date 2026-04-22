// src/pages/Register.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const Register = () => {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [form,    setForm]    = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim())           e.name     = "Name is required";
    else if (form.name.trim().length < 2) e.name = "Name must be at least 2 characters";

    if (!form.email.trim())                       e.email    = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(form.email))  e.email    = "Enter a valid email";

    if (!form.password)              e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Password must be at least 6 characters";

    if (!form.confirm)               e.confirm  = "Please confirm your password";
    else if (form.confirm !== form.password) e.confirm = "Passwords do not match";

    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      await register(form.name.trim(), form.email.toLowerCase().trim(), form.password);
      toast.success("Account created! Welcome to PayFlow 🚀");
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message || "Registration failed. Please try again.";
      toast.error(msg);
      setErrors({ server: msg });
    } finally {
      setLoading(false);
    }
  };

  // Password strength indicator
  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 6)  s++;
    if (p.length >= 10) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong", "Very Strong"][strength] || "";
  const strengthColor = ["", "#d63031", "#fdcb6e", "#fdcb6e", "#00b894", "#00b894"][strength] || "transparent";

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo-dot" />
          PayFlow
        </div>

        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Start processing payments in minutes</p>

        {errors.server && (
          <div className="alert alert-error">
            <span>⚠️</span>
            <span>{errors.server}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className={`form-input${errors.name ? " error" : ""}`}
              placeholder="Jane Doe"
              value={form.name}
              onChange={handleChange}
            />
            {errors.name && <p className="form-error">{errors.name}</p>}
          </div>

          {/* Email */}
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={`form-input${errors.email ? " error" : ""}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
            />
            {errors.email && <p className="form-error">{errors.email}</p>}
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              className={`form-input${errors.password ? " error" : ""}`}
              placeholder="Min. 6 characters"
              value={form.password}
              onChange={handleChange}
            />
            {/* Strength bar */}
            {form.password && (
              <div style={{ marginTop: 6 }}>
                <div style={{
                  height: 3,
                  borderRadius: 99,
                  background: "var(--c-surface-2)",
                  overflow: "hidden",
                }}>
                  <div style={{
                    height: "100%",
                    width: `${(strength / 5) * 100}%`,
                    background: strengthColor,
                    borderRadius: 99,
                    transition: "width 0.3s ease, background 0.3s ease",
                  }} />
                </div>
                <p style={{ fontSize: 11, color: strengthColor, marginTop: 3 }}>
                  {strengthLabel}
                </p>
              </div>
            )}
            {errors.password && <p className="form-error">{errors.password}</p>}
          </div>

          {/* Confirm password */}
          <div className="form-group">
            <label className="form-label" htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              className={`form-input${errors.confirm ? " error" : ""}`}
              placeholder="Re-enter password"
              value={form.confirm}
              onChange={handleChange}
            />
            {errors.confirm && <p className="form-error">{errors.confirm}</p>}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full btn-lg"
            disabled={loading}
            style={{ marginTop: 8 }}
          >
            {loading ? (
              <><span className="spinner" /> Creating account…</>
            ) : (
              "Create account"
            )}
          </button>
        </form>

        <p className="auth-link">
          Already have an account?{" "}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
