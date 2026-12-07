import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <p className="footer-brand">
            <strong>MedicHealth</strong>
            <span className="footer-note">
              Educational project. Fictional data only.
            </span>
          </p>

          <nav className="footer-links" aria-label="Footer">
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms of Service</a>
            <a href="#contact">Contact Support</a>
          </nav>
        </div>

        <p className="footer-copy">
          © 2026 MedicHealth Healthcare Systems. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
