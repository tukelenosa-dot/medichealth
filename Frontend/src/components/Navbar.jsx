import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import "./Navbar.css";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const closeMenu = () => setOpen(false);

  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/doctors", label: "Doctors" },
  ];
  if (user?.role === "patient") {
    links.push({ to: "/appointments", label: "My Appointments" });
  }
  if (user?.role === "doctor") {
    links.push({ to: "/patients", label: "My Patients" });
  }
  if (user) {
    links.push({ to: "/profile", label: "My Profile" });
  }

  function handleLogout() {
    logout();
    toast.success("You have been logged out.");
    closeMenu();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <path
                d="M3 12h4l2-5 4 10 2-5h6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          MedicHealth
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle menu"
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={() => setOpen(!open)}
        >
          <span />
          <span />
          <span />
        </button>

        <div id="nav-menu" className={open ? "nav-menu open" : "nav-menu"}>
          <nav className="nav-links" aria-label="Main">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  onClick={handleLogout}
                >
                  Logout
                </button>
                <Link
                  to="/profile"
                  className="avatar-btn"
                  aria-label="Your profile"
                  onClick={closeMenu}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6z" />
                  </svg>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-outline btn-small"
                  onClick={closeMenu}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-small"
                  onClick={closeMenu}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
