import { Link } from "react-router-dom";

const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export function MarketingFooter() {
  return (
    <footer className="legal-footer">
      <nav aria-label="Product">
        <a href="/#features">Features</a>
        <a href="/#how-it-works">How it works</a>
        <Link to="/signup">Create account</Link>
        <Link to="/login">Sign in</Link>
        <Link to="/app">Open SplitMate</Link>
        <a
          href={base + (base.endsWith("/api") ? "" : "/api") + "/health"}
          target="_blank"
          rel="noreferrer"
        >
          Service status
        </a>
      </nav>
      <nav aria-label="Legal">
        <Link to="/privacy">Privacy Policy</Link>
        <Link to="/terms">Terms of use</Link>
      </nav>
    </footer>
  );
}
