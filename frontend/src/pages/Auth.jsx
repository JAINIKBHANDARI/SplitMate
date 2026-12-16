import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, KeyRound, LockKeyhole, MailCheck } from "lucide-react";
import { GoogleButton } from "../components/GoogleButton";
import { Button, Field, Notice, Password, PublicHeader } from "../components/ui";
import { useAuth } from "../providers/auth";
import { api } from "../lib/api";
import { focusFirstInvalid } from "../lib/formErrors";

const copy = {
  login: ["Welcome back", "Sign in"],
  signup: ["Create your account", "Create account"],
  forgot: ["Forgot password?", "Send reset link"],
  reset: ["Set a new password", "Save new password"],
  link: ["Link your account", "Link and sign in"],
  sent: ["Check your inbox", "Return to sign in"],
};
export default function Auth({ mode }) {
  const { user, accept } = useAuth();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const remember = useRef(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, [busy]);
  const [errors, report] = useState({});
  const [link, setLink] = useState(null);
  const [attempt, retry] = useState(0);
  const [sent, setSent] = useState(false);
  const [last, update] = useState(mode);
  if (mode !== last) {
    update(mode);
    report({});
    setLink(null);
    setSent(false);
  }
  const token = params.get("token") || new URLSearchParams(location.hash.slice(1)).get("token");
  const origin = location.state?.from || params.get("from") || "/app";
  const destination = /^\/app(?:\/|$)/.test(origin) ? origin : "/app";
  const active = sent ? "sent" : link ? "link" : mode;
  const account = active === "login" || active === "signup";
  const signup = active === "signup";
  const login = active === "login";
  const [title, label] = copy[active];
  const invalid = active === "reset" && !token;
  if (user && account) return <Navigate to={destination} replace />;
  async function run(endpoint, data) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    report({});
    try {
      const result = await api.post("/auth/" + endpoint, data);
      if (endpoint === "forgot-password") {
        setSent(true);
        return;
      }
      accept(result, data.remember !== false);
      navigate(destination, { replace: true });
    } catch (error) {
      if (error.code === "LINK_PASSWORD")
        setLink({ credential: data.credential, email: error.email, remember: data.remember });
      else {
        if (endpoint === "google" && error.status !== 403) {
          setLink(null);
          retry((n) => n + 1);
        }
        report({ form: error.message });
      }
    } finally {
      lock.current = false;
      setBusy(false);
      setSlow(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const issues = {};
    if (signup && !data.name?.trim()) issues.name = "Enter your name.";
    if ((account || active === "forgot") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
      issues.email = "Enter a valid email address.";
    if (active !== "forgot" && !data.password) issues.password = "Enter your password.";
    if (signup || active === "reset") {
      if (data.password.length < 8) issues.password = "Use at least 8 characters.";
      if (data.confirmPassword !== data.password) issues.confirmPassword = "Passwords don’t match.";
    }
    if (Object.keys(issues).length) {
      report(issues);
      focusFirstInvalid(form, issues);
      return;
    }
    if (link)
      return run("google", {
        credential: link.credential,
        password: data.password,
        remember: link.remember,
      });
    if (login) data.remember = Boolean(data.remember);
    if (signup) data.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (active === "reset") data.token = token;
    run({ forgot: "forgot-password", reset: "reset-password" }[mode] || mode, data);
  }
  const state = { from: destination };
  return (
    <div className="public auth">
      <PublicHeader />
      <main className="auth-main">
        <div className="auth-sheet">
          <div className="slips" aria-hidden="true">
            <span />
            <span>
              {sent ? (
                <MailCheck />
              ) : link ? (
                <KeyRound />
              ) : account ? (
                <img src="/favicon.svg" alt="" />
              ) : (
                <LockKeyhole />
              )}
            </span>
          </div>
          <h1 key={title}>{title}</h1>
          {account && (
            <p className="auth-switch">
              {login ? "New to SplitMate? " : "Already have an account? "}
              <Link to={login ? "/signup" : "/login"} state={state}>
                {login ? "Create an account" : "Sign in"}
              </Link>
            </p>
          )}
          {active === "forgot" && (
            <p>Enter your email to receive a one-time password reset link.</p>
          )}
          {sent && (
            <p>
              If there’s an account for this email, a reset link will arrive shortly. The link
              expires in one hour.
            </p>
          )}
          {link && (
            <p>
              Enter the SplitMate password for <strong>{link.email}</strong> to connect Google to
              this account.
            </p>
          )}
          {params.has("expired") && login && (
            <Notice>Your session expired. Sign in to continue.</Notice>
          )}
          {invalid ? (
            <>
              <Notice error="This link is missing a reset token." />
              <Link className="btn" to="/forgot-password">
                Request another link
              </Link>
            </>
          ) : sent ? (
            <Link className="btn" to="/login" state={state}>
              {label}
            </Link>
          ) : (
            <form className="auth-form" onSubmit={submit} noValidate>
              {account && (
                <GoogleButton
                  disabled={busy}
                  attempt={attempt}
                  submit={(credential) =>
                    run("google", { credential, remember: remember.current?.checked ?? true })
                  }
                />
              )}
              {signup && (
                <Field
                  label="Your name"
                  name="name"
                  placeholder="Full name"
                  autoComplete="name"
                  required
                  error={errors.name}
                />
              )}
              {(account || active === "forgot") && (
                <Field
                  key="email"
                  label="Email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  required
                  error={errors.email}
                />
              )}
              {link && <input type="hidden" autoComplete="username" value={link.email} />}
              {active !== "forgot" && (
                <Password
                  key={active}
                  label={active === "reset" ? "New password" : "Password"}
                  placeholder={login || link ? "Enter password" : "At least 8 characters"}
                  name="password"
                  autoComplete={login || link ? "current-password" : "new-password"}
                  error={errors.password}
                />
              )}
              {(signup || active === "reset") && (
                <Password
                  label="Confirm password"
                  placeholder="Repeat password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  error={errors.confirmPassword}
                />
              )}
              {(login || link) && (
                <div className="pair">
                  <label className="check">
                    {login && (
                      <>
                        <input ref={remember} type="checkbox" name="remember" defaultChecked />
                        Remember me
                      </>
                    )}
                  </label>
                  <Link to="/forgot-password" state={state}>
                    Forgot password?
                  </Link>
                </div>
              )}
              {busy && slow && (
                <Notice>
                  The server is taking a little longer to respond. Please keep this page open.
                </Notice>
              )}
              <Notice error={errors.form} />
              <Button busy={busy}>
                {label}
                {!busy && <ArrowRight className="arrow" />}
              </Button>
            </form>
          )}
          {!account &&
            !sent &&
            (link ? (
              <button
                className="back"
                onClick={() => {
                  setLink(null);
                  retry((n) => n + 1);
                  report({});
                }}
              >
                <ArrowLeft />
                Cancel linking
              </button>
            ) : (
              <Link className="back" to="/login" state={state}>
                <ArrowLeft />
                Back to sign in
              </Link>
            ))}
        </div>
      </main>
      <footer>
        <Link to="/privacy">Privacy</Link>
        <span>·</span>
        <Link to="/terms">Terms</Link>
      </footer>
    </div>
  );
}
