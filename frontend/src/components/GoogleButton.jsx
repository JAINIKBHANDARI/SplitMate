import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useTheme } from "../providers/theme";
import { api } from "../lib/api";

let sdk;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!sdk) {
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      function fail() {
        clearTimeout(timer);
        script.remove();
        sdk = undefined;
        reject(new Error("Google couldn’t load."));
      }
      const timer = setTimeout(fail, 12000);
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => {
        clearTimeout(timer);
        if (window.google?.accounts?.id) resolve(window.google.accounts.id);
        else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
  }
  return sdk;
}

async function providers() {
  try {
    return await api.get("/auth/providers");
  } catch (error) {
    // Support a frontend rollout before the API has the discovery route.
    if (error.status === 404)
      return { googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || null };
    throw error;
  }
}

export function GoogleButton({ submit, disabled, attempt }) {
  const config = useQuery({
    queryKey: ["auth", "providers"],
    queryFn: providers,
    networkMode: "always",
    retry: (count, e) =>
      count < 1 && e.code !== "API_URL" && (!e.status || e.status >= 500) && navigator.onLine,
  });
  const id = config.data?.googleClientId;
  if (config.isError) {
    return (
      <div className="login-connection" role="status">
        {config.error.message}
        <button type="button" onClick={() => config.refetch()} disabled={config.isFetching}>
          {config.isFetching ? "Checking…" : "Check connection"}
        </button>
      </div>
    );
  }
  return (
    <div className="google" inert={disabled ? "" : undefined}>
      {config.isPending ? (
        <div className="google-slot" role="status">
          Connecting to SplitMate…
        </div>
      ) : id ? (
        <IdentityButton key={attempt} id={id} disabled={disabled} submit={submit} />
      ) : (
        <details className="google-info">
          <summary>
            Google sign-in <span>Unavailable</span>
            <ChevronDown size={15} />
          </summary>
          <small>
            Google sign-in hasn’t been set up for this site. You can still use email.
            {import.meta.env.DEV && " Set GOOGLE_CLIENT_ID in backend/.env and restart the API."}
          </small>
        </details>
      )}
      <div className="divider">{id ? "or use email" : "Continue with email"}</div>
    </div>
  );
}

function IdentityButton({ id, submit, disabled }) {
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
    let live = true;
    set("loading");
    ready(null);
    const controller = new AbortController();
    // Start only after mounting, so React's development checks don't issue two nonces.
    const start = setTimeout(() => {
      Promise.all([
        loadGoogle(),
        api.post("/auth/google/challenge", {}, { signal: controller.signal }),
      ])
        .then(([google, { nonce }]) => {
          if (!live) return;
          if (!nonce) throw new Error("Missing Google challenge.");
          google.initialize({
            client_id: id,
            nonce,
            auto_select: false,
            callback: (r) => {
              if (live && r.credential) callback.current(r.credential);
            },
          });
          ready(google);
        })
        .catch(() => {
          if (live) set("failed");
        });
    }, 0);
    return () => {
      live = false;
      clearTimeout(start);
      controller.abort();
    };
  }, [id, retry]);

  useEffect(() => {
    if (!sdkId) return;
    const host = mount.current;
    let prev = 0;
    const observer = new ResizeObserver(() => {
      const width = Math.min(400, Math.floor(host.clientWidth));
      if (width === prev || !width) return;
      prev = width;
      host.replaceChildren();
      try {
        sdkId.renderButton(host, {
          theme: resolvedTheme === "dark" ? "filled_black" : "outline",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          width,
        });
        set("ready");
      } catch {
        set("failed");
      }
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      host.replaceChildren();
    };
  }, [sdkId, resolvedTheme]);

  return (
    <div className="google-slot">
      <div ref={mount} />
      {state === "failed" ? (
        <button type="button" className="btn secondary" onClick={() => refresh((n) => n + 1)}>
          Retry Google sign-in
        </button>
      ) : state === "loading" ? (
        <small role="status">Loading Google sign-in…</small>
      ) : null}
    </div>
  );
}
