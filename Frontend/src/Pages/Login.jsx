import usePageTitle from "../hooks/usePageTitle";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Field from "../components/Field";
import "./Auth.css";

export default function Login() {
  usePageTitle("Login");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [role, setRole] = useState("patient");
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const isDoctor = role === "doctor";

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  function switchRole(nextRole) {
    setRole(nextRole);
    setErrors({});
    setServerError("");
  }

  const inputProps = (name) => ({
    id: name,
    name,
    value: form[name],
    onChange: handleChange,
    "aria-invalid": errors[name] ? "true" : "false",
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const found = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      found.email = "Enter a valid email address.";
    }
    if (!form.password) found.password = "Enter your password.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const user = await login(role, form.email, form.password, remember);
      toast.success(`Welcome back, ${user.firstName}.`);
      // Go back to the page they were trying to open, or a sensible default.
      const from = location.state?.from;
      navigate(from || (user.role === "patient" ? "/appointments" : "/patients"), {
        replace: true,
      });
    } catch (error) {
      setServerError(error.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-brand">
        <span className="auth-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
            <path
              d="M3 12h4l2-5 4 10 2-5h6"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h1>MedicHealth</h1>
        <p>Modern Healthcare Management System</p>
      </header>

      <div className="auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={!isDoctor}
            className={!isDoctor ? "auth-tab active" : "auth-tab"}
            onClick={() => switchRole("patient")}
          >
            Patient
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isDoctor}
            className={isDoctor ? "auth-tab active" : "auth-tab"}
            onClick={() => switchRole("doctor")}
          >
            Doctor
          </button>
        </div>

        <div className="auth-heading">
          <h2>{isDoctor ? "Doctor Login" : "Patient Login"}</h2>
          <p>Welcome back. Log in to continue.</p>
        </div>

        {serverError && (
          <p className="auth-alert" role="alert">
            {serverError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email Address" name="email" error={errors.email}>
            <input
              type="email"
              autoComplete="email"
              placeholder="Email Address"
              {...inputProps("email")}
            />
          </Field>

          <Field label="Password" name="password" error={errors.password}>
            <div className="auth-password">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                {...inputProps("password")}
              />
              <button
                type="button"
                className="auth-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-pressed={showPassword}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </Field>

          <label className="auth-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            Keep me signed in on this device
          </label>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-switch">
          New to MedicHealth? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}
