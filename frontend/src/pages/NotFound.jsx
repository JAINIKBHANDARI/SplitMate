import { Link } from "react-router-dom";
import { PublicHeader } from "../components/ui";
export default function NotFound() {
  return (
    <div className="public">
      <PublicHeader />
      <main className="invite stack">
        <p>404</p>
        <h1>Page not found</h1>
        <p>Check the link or return to your groups.</p>
        <Link to="/app" className="btn">
          Back to SplitMate
        </Link>
      </main>
    </div>
  );
}
