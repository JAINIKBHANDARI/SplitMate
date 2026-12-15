import { useEffect, useRef, useState } from "react";
import { useTheme } from "../providers/theme";
import { api } from "../lib/api";

const id = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let sdk;
function loadGoogle() {
  if (!sdk)
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve(window.google.accounts.id);
      script.onerror = () => {
        sdk = undefined;
        script.remove();
        reject(new Error("Google couldn’t load."));
      };
      document.head.append(script);
    });
  return sdk;
}
export function GoogleButton({ submit, disabled, attempt }) {
  const mount = useRef(null);
  const callback = useRef();
  callback.current = (credential) => {
    if (!disabled) submit(credential);
  };
  const [state, set] = useState("loading");
  const [retry, refresh] = useState(0);
  const { resolvedTheme } = useTheme();
  const [sdkId, ready] = useState(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    set("loading");
    ready(null);
    const timer = setTimeout(() => {
      if (live) set("failed");
    }, 12000);
    Promise.all([loadGoogle(), api.post("/auth/google/challenge")])
      .then(([google, { nonce }]) => {
        if (!live) return;
        google.initialize({
          client_id: id,
          nonce,
          auto_select: false,
          callback: (r) => {
            if (live && r.credential) callback.current(r.credential);
          },
        });
        ready(google);
        set("ready");
      })
      .catch(() => {
        if (live) set("failed");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [attempt, retry]);
  useEffect(() => {
    if (!sdkId) return;
    const host = mount.current;
    let prev = 0;
    const observer = new ResizeObserver(() => {
      const width = Math.min(400, host.clientWidth);
      if (width === prev || !width) return;
      prev = width;
      host.replaceChildren();
      sdkId.renderButton(host, {
        theme: resolvedTheme === "dark" ? "filled_black" : "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        width,
      });
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      host.replaceChildren();
    };
  }, [sdkId, resolvedTheme]);
  if (!id) return null;
  return (
    <div className="google" inert={disabled ? "" : undefined}>
      {state === "failed" ? (
        <button type="button" className="btn secondary" onClick={() => refresh((n) => n + 1)}>
          Retry Google sign-in
        </button>
      ) : state === "loading" ? (
        <small role="status">Loading Google sign-in…</small>
      ) : null}
      <div ref={mount} />
      <div className="divider">or use email</div>
    </div>
  );
}
