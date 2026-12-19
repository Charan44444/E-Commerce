import { Component } from "react";

// If any page crashes while rendering, show a friendly message instead of a
// blank screen. (Error boundaries must be class components in React.)
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container section">
        <div className="empty-state">
          <h3>Something went wrong</h3>
          <p className="muted">An unexpected error occurred on this page. Please try again.</p>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="btn btn-ghost" href="/">
              Go to home page
            </a>
          </div>
        </div>
      </div>
    );
  }
}
