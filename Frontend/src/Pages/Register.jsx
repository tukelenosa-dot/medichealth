import usePageTitle from "../hooks/usePageTitle";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Field from "../components/Field";
import "./Auth.css";

const specialties = [
  "General Practice",
  "Cardiology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "Neurology",
  "Gynecology",
  "Psychiatry",
  "Other",
];

const emptyForm = {
  firstName: "",
  lastName: "",
  staffId: "",
  specialty: "",
  email: "",
  phone: "",
  gender: "male",
  password: "",
  confirmPassword: "",
};

export default function Register() {
  usePageTitle("Register");
  const { register } = useAuth();
  const [role, setRole] = useState("patient");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [result, setResult] = useState(null);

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

  function validate() {
    const found = {};

    if (!form.firstName.trim()) found.firstName = "Enter your first name.";
    if (!form.lastName.trim()) found.lastName = "Enter your last name.";

    if (isDoctor) {
      if (!form.staffId.trim()) found.staffId = "Enter your staff ID.";
      if (!form.specialty) found.specialty = "Choose your specialty.";
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      found.email = "Enter a valid email address.";
    }
    if (!/^\+?[0-9\s-]{10,15}$/.test(form.phone.trim())) {
      found.phone = "Enter a valid phone number (10 to 15 digits).";
    }
    if (form.password.length < 8) {
      found.password = "Use at least 8 characters.";
    }
    if (form.confirmPassword !== form.password) {
      found.confirmPassword = "Passwords do not match.";
    }
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const data = await register(role, form);
      setResult(data);
    } catch (error) {
      setServerError(error.message || "Something went wrong. Please try again.");
    } finally {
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
        {result ? (
          <div className="auth-success" role="status">
            <span className="auth-check" aria-hidden="true">✓</span>

            {result.role === "patient" ? (
              <>
                <h2>Account created</h2>
                <p>Welcome to MedicHealth. Your Patient ID is:</p>
                <p className="auth-id">{result.patientId}</p>
                <p className="auth-hint">
                  Keep this ID safe. You will need it when you visit the hospital.
                </p>
              </>
            ) : (
              <>
                <h2>Doctor account created</h2>
                <p>
                  Your staff ID <strong>{result.staffId}</strong> was verified.
                  You can now log in.
                </p>
              </>
            )}

            <Link to="/login" className="auth-submit auth-link-button">
              Go to Login
            </Link>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist" aria-label="Account type">
              <button
                type="button"
                role="tab"
                aria-selected={!isDoctor}
                className={!isDoctor ? "auth-tab active" : "auth-tab"}
                onClick={() => switchRole("patient")}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" strokeLinecap="round" />
                </svg>
                Patient
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isDoctor}
                className={isDoctor ? "auth-tab active" : "auth-tab"}
                onClick={() => switchRole("doctor")}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="10" cy="8" r="4" />
                  <path d="M2 21c0-4 3.6-6 8-6" strokeLinecap="round" />
                  <path d="M16 18l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Doctor
              </button>
            </div>

            <div className="auth-heading">
              <h2>{isDoctor ? "Doctor Registration" : "Patient Registration"}</h2>
              <p>
                {isDoctor
                  ? "Register with the staff ID issued to you"
                  : "Create your patient account"}
              </p>
            </div>

            {serverError && (
              <p className="auth-alert" role="alert">
                {serverError}
              </p>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth-row">
                <Field label="First Name" name="firstName" error={errors.firstName}>
                  <input type="text" autoComplete="given-name" placeholder="First Name" {...inputProps("firstName")} />
                </Field>
                <Field label="Last Name" name="lastName" error={errors.lastName}>
                  <input type="text" autoComplete="family-name" placeholder="Last Name" {...inputProps("lastName")} />
                </Field>
              </div>

              {isDoctor && (
                <>
                  <Field
                    label="Staff ID"
                    name="staffId"
                    error={errors.staffId}
                    hint="The ID you already received from MedicHealth."
                  >
                    <input type="text" autoComplete="off" placeholder="Staff ID" {...inputProps("staffId")} />
                  </Field>

                  <Field label="Specialty" name="specialty" error={errors.specialty}>
                    <select {...inputProps("specialty")}>
                      <option value="">Select your specialty</option>
                      {specialties.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </Field>
                </>
              )}

              <Field label="Email Address" name="email" error={errors.email}>
                <input type="email" autoComplete="email" placeholder="Email Address" {...inputProps("email")} />
              </Field>

              <Field label="Phone Number" name="phone" error={errors.phone}>
                <input type="tel" autoComplete="tel" placeholder="Phone Number" {...inputProps("phone")} />
              </Field>

              <fieldset className="auth-gender">
                <legend>Gender</legend>
                <label>
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={form.gender === "male"}
                    onChange={handleChange}
                  />
                  Male
                </label>
                <label>
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={form.gender === "female"}
                    onChange={handleChange}
                  />
                  Female
                </label>
              </fieldset>

              <Field label="Password" name="password" error={errors.password} hint="At least 8 characters.">
                <div className="auth-password">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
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

              <Field label="Confirm Password" name="confirmPassword" error={errors.confirmPassword}>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm Password"
                  {...inputProps("confirmPassword")}
                />
              </Field>

              {!isDoctor && (
                <p className="auth-note">
                  Your Patient ID is generated automatically after you register.
                </p>
              )}

              <button type="submit" className="auth-submit" disabled={loading}>
                {loading ? "Creating account..." : "Register"}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
