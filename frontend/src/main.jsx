import { StrictMode, lazy, Suspense, Component } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import { ThemeProvider } from "./providers/theme";
import Landing from "./pages/Landing";

const Workspace = lazy(() => import("./Workspace"));

class Recovery extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="p-8" role="alert">
          This page couldn’t load.{" "}
          <button className="underline" onClick={() => window.location.reload()}>
            Reload SplitMate
          </button>
        </main>
      );
    return this.props.children;
  }
}
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Recovery>
      <ThemeProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="boot" role="status">
                Opening SplitMate…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/*" element={<Workspace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ThemeProvider>
    </Recovery>
  </StrictMode>,
);
