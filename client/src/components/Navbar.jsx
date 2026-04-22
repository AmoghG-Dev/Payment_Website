// src/components/Navbar.jsx
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Brand */}
        <NavLink to="/dashboard" className="navbar-brand">
          <span className="navbar-brand-dot" />
          PayFlow
        </NavLink>

        {/* Nav links */}
        <div className="navbar-nav">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/payment"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Make Payment
          </NavLink>
        </div>

        {/* User section */}
        <div className="navbar-user">
          <div className="user-avatar" title={user?.name}>
            {initials}
          </div>
          <span style={{ fontSize: 13, color: "var(--c-text-2)" }}>
            {user?.name?.split(" ")[0]}
          </span>
          <button
            onClick={handleLogout}
            className="btn btn-ghost"
            style={{ fontSize: 12, padding: "5px 10px" }}
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
