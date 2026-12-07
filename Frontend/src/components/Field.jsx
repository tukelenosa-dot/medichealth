export default function Field({ label, name, error, hint, children }) {
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && !error && <p className="auth-hint">{hint}</p>}
      {error && (
        <p className="auth-error" id={`${name}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
