import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { changePassword } from "../api";
import usePageTitle from "../hooks/usePageTitle";

const FIELDS = [
  { name: "current", label: "Current password", autoComplete: "current-password" },
  {
    name: "next",
    label: "New password",
    autoComplete: "new-password",
    hint: "At least 8 characters.",
  },
  { name: "confirm", label: "Confirm new password", autoComplete: "new-password" },
];

export default function ChangePassword() {
  usePageTitle("Change password");
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  function validate() {
    const found = {};
    if (!form.current) found.current = "Enter your current password.";
    if (form.next.length < 8) {
      found.next = "Use at least 8 characters.";
    } else if (form.next === form.current) {
      found.next = "The new password must be different from the current one.";
    }
    if (form.confirm !== form.next) found.confirm = "Passwords do not match.";
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword(user.id, form.current, form.next);
      toast.success("Your password was changed.");
      navigate("/profile");
    } catch (error) {
      setServerError(error.message || "Could not change your password.");
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>Change password</h1>
          <p>Choose a new password for your account.</p>
        </div>

        <div className="card profile-card">
          {serverError && (
            <p className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
              {serverError}
            </p>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {FIELDS.map((field) => (
              <div key={field.name}>
                <label className="control-label" htmlFor={field.name}>
                  {field.label}
                </label>
                <input
                  id={field.name}
                  name={field.name}
                  type={showPasswords ? "text" : "password"}
                  className="control"
                  autoComplete={field.autoComplete}
                  value={form[field.name]}
                  onChange={handleChange}
                  aria-invalid={errors[field.name] ? "true" : "false"}
                  aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                />
                {errors[field.name] ? (
                  <p className="field-error" id={`${field.name}-error`} role="alert">
                    {errors[field.name]}
                  </p>
                ) : (
                  field.hint && <p className="field-hint">{field.hint}</p>
                )}
              </div>
            ))}

            <label className="check-row">
              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(event) => setShowPasswords(event.target.checked)}
              />
              Show passwords
            </label>

            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? "Saving..." : "Change password"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
