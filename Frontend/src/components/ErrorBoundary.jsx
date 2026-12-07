import { Component } from "react";

// Shows a friendly screen instead of a blank page if a component crashes.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unexpected error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page">
          <div className="container state">
            <h2>Something went wrong</h2>
            <p>An unexpected error happened. Please go back to the home page and try again.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.assign("/")}
            >
              Back to Home
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
