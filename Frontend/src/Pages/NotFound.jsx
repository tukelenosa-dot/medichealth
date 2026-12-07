import usePageTitle from "../hooks/usePageTitle";
import { Link } from "react-router-dom";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <main className="page">
      <div className="container state not-found">
        <h1>404</h1>
        <h2>Page not found</h2>
        <p>The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    </main>
  );
}
