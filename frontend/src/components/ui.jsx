import { useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronDown,
  CloudOff,
  Eye,
  EyeOff,
  House,
  LoaderCircle,
  MountainSnow,
  Moon,
  Palmtree,
  ReceiptText,
  Sun,
  TentTree,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "../providers/theme";
import { initials, money } from "../lib/format";

export function Brand({ to = "/" }) {
  return (
    <Link to={to} className="brand" aria-label="SplitMate home">
      <img src="/favicon.svg" alt="" width="32" height="32" />
      <span>SplitMate</span>
    </Link>
  );
}
export function ThemeSwitch({ label = false }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const title = "Switch to " + (dark ? "light" : "dark") + " mode";
  return (
    <button
      className={"theme-button " + (label ? "nav-item" : "icon-button")}
      type="button"
      aria-label={label ? "Dark mode" : title}
      role={label ? "switch" : undefined}
      aria-checked={label ? dark : undefined}
      data-tip={label ? undefined : title}
      onClick={toggleTheme}
    >
      <span className="theme-icon">
        <Sun />
        <Moon />
      </span>
      {label && (
        <>
          <span>Dark mode</span>
          <span className="switch" aria-hidden="true" />
        </>
      )}
    </button>
  );
}
export function PublicHeader() {
  return (
    <header className="public-header">
      <Brand />
      <ThemeSwitch />
    </header>
  );
}
export function Button({ children, busy, variant = "", className = "", disabled, ...props }) {
  return (
    <button
      className={["btn", variant, className].join(" ")}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy && <LoaderCircle className="spin" />}
      {children}
    </button>
  );
}
export function IconButton({ label, children, ...props }) {
  return (
    <button type="button" data-tip={label} aria-label={label} className="icon-button" {...props}>
      {children}
    </button>
  );
}
export function Field({ label, error, children, hint, ...props }) {
  const id = useId();
  return (
    <div className="control">
      <label htmlFor={id}>{label}</label>
      {children ? (
        children(id)
      ) : (
        <input
          className="field"
          id={id}
          aria-invalid={!!error}
          aria-describedby={error || hint ? id + "-help" : undefined}
          {...props}
        />
      )}
      {(error || hint) && (
        <small id={id + "-help"} className={error ? "error" : ""} role={error ? "alert" : undefined}>
          {error || hint}
        </small>
      )}
    </div>
  );
}
export function Select({ label, children, ...props }) {
  return (
    <Field label={label}>
      {(id) => (
        <select className="field" {...props} id={id}>
          {children}
        </select>
      )}
    </Field>
  );
}
export function Password({ label, error, ...props }) {
  const [shown, show] = useState(false);
  return (
    <Field label={label} error={error}>
      {(id) => (
        <div className="pass">
          <input
            className="field"
            type={shown ? "text" : "password"}
            required
            maxLength={128}
            id={id}
            aria-invalid={!!error}
            aria-describedby={error ? id + "-help" : undefined}
            {...props}
          />
          <IconButton
            label={(shown ? "Hide " : "Show ") + label.toLowerCase()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => show(!shown)}
          >
            {shown ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
      )}
    </Field>
  );
}
export function Choice({ options, value, onChange, label }) {
  const items = Object.entries(options);
  return (
    <div
      className="choice"
      aria-label={label}
      role="group"
      style={{ "--count": items.length, "--index": items.findIndex(([key]) => value === key) }}
    >
      {items.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
export function Dialog({ title, children, onClose, busy = false, drawer = false }) {
  const ref = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    const node = ref.current;
    const opener = document.activeElement;
    node.showModal();
    node.querySelector("[data-focus]")?.focus();
    return () => {
      node.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={drawer ? "drawer" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
    >
      <div className="dialog-content">
        <div className="section-heading">
          <h2 id={id}>{title}</h2>
          <IconButton label="Close" disabled={busy} onClick={onClose}>
            <X />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Actions({ cancel, save, label, danger = false, disabled }) {
  return (
    <>
      <Notice error={save.error} />
      <div className="actions">
        <Button type="button" variant="secondary" disabled={save.isPending} onClick={cancel}>
          Cancel
        </Button>
        <Button busy={save.isPending} disabled={disabled} variant={danger ? "danger" : ""}>
          {label}
        </Button>
      </div>
    </>
  );
}
export function Confirm({ title, children, cancel, save, onSubmit, label }) {
  return (
    <Dialog title={title} onClose={cancel} busy={save.isPending}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!save.isPending) onSubmit();
        }}
      >
        <p>{children}</p>
        <Actions cancel={cancel} save={save} label={label} danger />
      </form>
    </Dialog>
  );
}
export function Avatar({ user }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(user?.name)}
    </span>
  );
}
export function GroupIcon({ group }) {
  const name = group.name.toLowerCase();
  const index = /home|house|room|flat|rent/.test(name)
    ? 0
    : /trip|goa|beach|bali|holiday/.test(name)
      ? 1
      : /trek|hill|mount/.test(name)
        ? 2
        : [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
  const Icon = [House, Palmtree, MountainSnow, Users, TentTree][index];
  return (
    <span className={"tile tone-" + index}>
      <Icon />
    </span>
  );
}
export function Money({ amount, currency, animate = false }) {
  const text = money(amount, currency);
  return (
    <span
      key={text}
      className={"money" + (animate ? " change" : "") + (text.length > 12 ? " long-value" : "")}
      style={{ "--digits": text.length }}
    >
      {text}
    </span>
  );
}
export function Balance({ amount, currency }) {
  return (
    <span className={"balance " + (amount > 0 ? "positive" : amount < 0 ? "negative" : "")}>
      {!amount ? (
        <>
          <Check />
          Settled up
        </>
      ) : (
        <>
          <small>{amount > 0 ? "You’re owed" : "You owe"}</small>
          <Money amount={Math.abs(amount)} currency={currency} />
        </>
      )}
    </span>
  );
}
export function Empty({ title, children, icon: Icon = ReceiptText }) {
  return (
    <div className="empty">
      <Icon />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function Notice({ error, children }) {
  if (!error && !children) return null;
  return (
    <div className={error ? "notice error" : "notice"} role={error ? "alert" : "status"}>
      {error?.message || error || children}
    </div>
  );
}
export function Failure({ query }) {
  return (
    <Empty icon={CloudOff} title={query.error?.message || "This page is unavailable."}>
      <Button variant="secondary" busy={query.isFetching} onClick={() => query.refetch()}>
        Try again
      </Button>
    </Empty>
  );
}
export function Skeleton() {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">Loading…</span>
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
export function Result({ query, children }) {
  if (query.isPending) return <Skeleton />;
  if (query.isError) return <Failure query={query} />;
  return children;
}
export function Disclosure({ summary, children }) {
  const [open, set] = useState(false);
  const id = useId();
  return (
    <div className="disclosure">
      <button className="row" aria-expanded={open} aria-controls={id} onClick={() => set(!open)}>
        {summary}
        <ChevronDown className="chevron" />
      </button>
      <div id={id} className="reveal" aria-hidden={!open} inert={open ? undefined : ""}>
        <div>{open && children}</div>
      </div>
    </div>
  );
}
