import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  ChartPie,
  Check,
  CheckCircle2,
  Github,
  Heart,
  Home,
  LayoutDashboard,
  Mail,
  Monitor,
  Moon,
  Plane,
  ReceiptText,
  Sparkles,
  Sun,
  TrendingUp,
  Menu,
  X,
  Users,
  Utensils,
  WalletCards,
  Zap,
} from "lucide-react";
import "./landingSections.css";
import { useTheme } from "../providers/theme";

const DemoChart = lazy(() => import("../components/DemoChart"));
function Chart({ ...props }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return visible ? (
    <Suspense fallback={null}>
      <DemoChart {...props} />
    </Suspense>
  ) : (
    <div ref={ref} className="h-full" />
  );
}

const INR = "\u20B9";
const githubUrl = "https://github.com/JAINIKBHANDARI/SplitMate";

const navItems = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Dashboard", href: "#dashboard-preview" },
  { label: "Contact", href: "#contact" },
];

const featureGroups = [
  {
    title: "Expense tracking",
    short: "Expenses",
    icon: ReceiptText,
    body: "Log a bill, choose who shared it and split it equally or set a custom amount.",
    label: "Total spent",
    value: "₹4,800",
    note: "₹1,200 per person",
    rows: [
      ["Beach stay", "Mira paid", "₹3,200", Home],
      ["Dinner", "Kabir paid", "₹1,200", Utensils],
      ["Airport taxi", "Riya paid", "₹400", ReceiptText],
    ],
  },
  {
    title: "Simplified settlements",
    short: "Balances",
    icon: Zap,
    body: "See who owes whom and settle the group’s balance with fewer transfers.",
    label: "Mira receives",
    value: "₹2,000",
    note: "2 transfers",
    rows: [
      ["Aman → Mira", "To pay", "₹1,200", ArrowRight],
      ["Riya → Mira", "To pay", "₹800", ArrowRight],
      ["Kabir", "Paid his share", "Settled", Check],
    ],
  },
  {
    title: "Spending insights",
    short: "Insights",
    icon: BarChart3,
    body: "Compare spending by category and track monthly totals for each group.",
    label: "Largest expense",
    value: "₹3,200",
    note: "Accommodation",
    rows: [
      ["Stay", "67%", "₹3,200", Home, 67],
      ["Food", "25%", "₹1,200", Utensils, 25],
      ["Travel", "8%", "₹400", Plane, 8],
    ],
  },
];

const workSteps = [
  { title: "Create a group", body: "Give your trip a name and choose a currency.", icon: Plane },
  { title: "Add friends", body: "Share an invite link or add guests by name.", icon: Users },
  {
    title: "Split the bill",
    body: "Record who paid and choose how to divide the cost.",
    icon: ReceiptText,
  },
  { title: "Settle up", body: "Check who owes whom and record each payment.", icon: CheckCircle2 },
];

const useCases = [
  { title: "Trips", detail: "Flights, stays, cabs and shared plans.", icon: Plane },
  { title: "Flatmates", detail: "Rent, utilities and groceries stay fair.", icon: Home },
  { title: "Office Teams", detail: "Lunches, supplies and team events.", icon: Briefcase },
  { title: "Lunch Groups", detail: "Daily meals without daily reminders.", icon: Utensils },
  { title: "Events", detail: "Parties, gifts and one-off celebrations.", icon: CalendarDays },
  { title: "Couples", detail: "Shared routines with no awkward math.", icon: Heart },
  { title: "Family", detail: "Household spending with a clear trail.", icon: Users },
];

const testimonials = [
  {
    quote: "Finally no more arguments after every trip.",
    person: "Aarav",
    detail: "Weekend planner",
  },
  {
    quote: "Better than maintaining Excel sheets.",
    person: "Mira",
    detail: "Flatmate treasurer",
  },
  {
    quote: "Our hostel now tracks every shared expense.",
    person: "Dev",
    detail: "Hostel committee",
  },
];

const recentExpenses = [
  { label: "Goa villa", amount: 18400, meta: "Travel group" },
  { label: "June groceries", amount: 4260, meta: "Flatmates" },
  { label: "Office lunch", amount: 2150, meta: "Design team" },
];

const settlements = [
  { from: "Nisha", to: "You", amount: 1680 },
  { from: "You", to: "Kabir", amount: 920 },
  { from: "Aman", to: "Riya", amount: 740 },
];

const lineData = {
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  values: [8400, 12600, 9800, 16100, 18750, 22400],
};

const categoryData = [
  { label: "Travel", value: 38, color: "#8BE9A8" },
  { label: "Food", value: 26, color: "#F5C36B" },
  { label: "Rent", value: 22, color: "#7AA7FF" },
  { label: "Events", value: 14, color: "#FF7676" },
];

export default function Landing() {
  const { resolvedTheme, themePreference, setThemePreference } = useTheme();
  const page = useRef(null);
  useEffect(() => {
    // Everything is visible by default. Start each entrance just once, near the viewport.
    if (!window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    const frame = requestAnimationFrame(() => {
      page.current
        .querySelectorAll(
          ".landing-hero-visual, .landing-stats, .landing-metrics, article, h2, .landing-dashboard-panel",
        )
        .forEach((node) => observer.observe(node));
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  const chartTheme = useMemo(
    () => ({
      text: resolvedTheme === "dark" ? "#9A9A9A" : "#626262",
      grid: resolvedTheme === "dark" ? "rgba(255,255,255,.08)" : "rgba(20,20,20,.08)",
      tooltip: resolvedTheme === "dark" ? "#212121" : "#151515",
      line: resolvedTheme === "dark" ? "#8BE9A8" : "#13795d",
      fill: resolvedTheme === "dark" ? "rgba(139,233,168,.15)" : "rgba(19,121,93,.12)",
    }),
    [resolvedTheme],
  );

  return (
    <div ref={page} className="landing-page min-h-screen">
      <LandingBackground />
      <LandingHeader themePreference={themePreference} setThemePreference={setThemePreference} />
      <main className="relative z-10">
        <HeroSection />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <UseCasesSection />
        <DashboardPreview chartTheme={chartTheme} />
        <TestimonialsSection />
        <FinalCtaSection />
      </main>
    </div>
  );
}

function LandingBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="landing-ambient" />
      <div className="landing-grid" />
      <div className="landing-noise" />
    </div>
  );
}

function LandingHeader({ themePreference, setThemePreference }) {
  const [menu, setMenu] = useState(false);
  const toggle = useRef(null);
  const [active, setActive] = useState("#home");

  useEffect(() => {
    const sections = navItems.map(({ href }) => document.querySelector(href));
    const target = () => sections.find((section) => "#" + section.id === location.hash);
    let pinned = target();
    let observer;
    // Native fragment navigation covers clicks and history. Keep an aligned
    // fragment under the header on zoom, but leave manual reading positions alone.
    function rememberPosition() {
      const section = target();
      const top = toggle.current.closest("header").getBoundingClientRect().bottom;
      pinned = section && Math.abs(section.getBoundingClientRect().top - top) < 3 ? section : null;
    }
    function align() {
      if (pinned?.isConnected && pinned === target()) {
        pinned.scrollIntoView({ behavior: "instant" });
      }
    }
    function trackSection() {
      align();
      if (!window.IntersectionObserver) return;
      observer?.disconnect();
      const line = Math.round(innerHeight * 0.3);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActive("#" + entry.target.id);
          }
        },
        { rootMargin: `-${line}px 0px -${innerHeight - line - 1}px 0px` },
      );
      sections.forEach((section) => observer.observe(section));
    }
    trackSection();
    document.fonts.ready.then(align);
    document.addEventListener("scrollend", rememberPosition);
    window.addEventListener("resize", trackSection);
    return () => {
      pinned = null;
      observer?.disconnect();
      document.removeEventListener("scrollend", rememberPosition);
      window.removeEventListener("resize", trackSection);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    document.querySelector("#section-links a")?.focus({ preventScroll: true });
    function close(event) {
      if (event.type === "keydown") {
        if (event.key !== "Escape") return;
        toggle.current?.focus();
      } else if (toggle.current?.closest("nav")?.contains(event.target)) return;
      setMenu(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--landing-border)] bg-[var(--landing-header)] backdrop-blur-md">
      <nav
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
        onClick={(e) => {
          if (e.target.closest("a")) setMenu(false);
        }}
        className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-7"
      >
        <a href="#home" className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg border border-[var(--landing-border)] bg-[var(--landing-elevated)] text-sm font-black text-[var(--landing-text)] shadow-[0_10px_30px_var(--landing-shadow)]">
            S
          </span>
          <span className="leading-none">
            <span className="block text-base font-black">SplitMate</span>
            <span className="hidden text-xs font-semibold text-[var(--landing-muted)] sm:block">
              Smart Expense Splitter
            </span>
          </span>
        </a>
        <div id="section-links" className="section-links" data-open={menu}>
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={active === item.href ? "location" : undefined}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--landing-muted)] transition hover:bg-[var(--landing-card)] hover:text-[var(--landing-text)]"
            >
              {item.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link className="landing-sign-in" to="/login">
            Sign in
          </Link>
          <ThemeSwitch preference={themePreference} onChange={setThemePreference} />
          <button
            ref={toggle}
            className="section-menu"
            type="button"
            aria-controls="section-links"
            aria-expanded={menu}
            aria-label="Sections"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="hidden sm:block">
            <CtaLink to="/signup" size="sm">
              Get Started
            </CtaLink>
          </div>
        </div>
      </nav>
    </header>
  );
}

function ThemeSwitch({ preference, onChange }) {
  const options = [
    { value: "light", label: "Light theme", icon: Sun },
    { value: "dark", label: "Dark theme", icon: Moon },
    { value: "system", label: "System theme", icon: Monitor },
  ];

  return (
    <div className="grid grid-cols-3 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-1 shadow-[0_10px_28px_var(--landing-shadow)]">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={preference === value}
          title={label}
          onClick={() => onChange(value)}
          className={`grid size-8 place-items-center rounded-md transition ${
            preference === value
              ? "bg-[var(--landing-elevated)] text-[var(--landing-text)]"
              : "text-[var(--landing-muted)] hover:text-[var(--landing-text)]"
          }`}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}

function HeroSection() {
  return (
    <section id="home" className="landing-section px-5 sm:px-7">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[minmax(0,.94fr)_minmax(25rem,1.06fr)]">
        <div>
          <p className="landing-eyebrow inline-flex items-center gap-2 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] px-3 py-2 shadow-[0_12px_36px_var(--landing-shadow)]">
            <Sparkles className="size-3.5 text-[var(--landing-success)]" />
            SplitMate - Smart Expense Splitter
          </p>
          <SplitMateTitle />
          <p className="mt-7 max-w-2xl text-base leading-8 text-[var(--landing-muted)] sm:text-lg">
            Share expenses with friends, roommates and teammates. Record who paid, split the bill
            and see exactly who owes what.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CtaLink to="/signup" icon={ArrowRight}>
              Get Started
            </CtaLink>
            <CtaLink href="#dashboard-preview" variant="secondary" icon={LayoutDashboard}>
              View Demo
            </CtaLink>
          </div>
          <div className="landing-stats mt-10 grid max-w-xl grid-cols-3 gap-3">
            <HeroStat label="tracked" value={184200} prefix={INR} />
            <HeroStat label="groups" value={128} suffix="+" />
            <HeroStat label="fewer transfers" value={64} suffix="%" />
          </div>
        </div>

        <div>
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function SplitMateTitle() {
  return (
    <h1
      aria-label="SplitMate"
      className="landing-wordmark mt-7 tracking-[-.015em] pb-2 text-[clamp(2.6rem,14vw,3.75rem)] font-black leading-none text-[var(--landing-text)] sm:text-8xl lg:text-[clamp(4.7rem,6.6vw,6rem)]"
    >
      <span aria-hidden="true">
        {"SplitMate".split("").map((letter, i) => (
          <span key={i} style={{ "--i": i }}>
            {letter}
          </span>
        ))}
      </span>
      <sup
        aria-hidden="true"
        className="ml-2 align-top text-4xl text-[var(--landing-success)] sm:text-6xl"
      >
        *
      </sup>
    </h1>
  );
}
function HeroStat({ label, value, prefix = "", suffix = "" }) {
  return (
    <div className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-3 shadow-[0_14px_34px_var(--landing-shadow)]">
      <p className="landing-number text-lg font-black text-[var(--landing-text)] sm:text-xl">
        <Counter value={value} prefix={prefix} suffix={suffix} />
      </p>
      <p className="mt-1 text-xs font-semibold text-[var(--landing-muted)]">{label}</p>
    </div>
  );
}

function HeroVisual() {
  return (
    <div className="landing-hero-visual relative min-h-[34rem] overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-4 shadow-[0_28px_90px_var(--landing-shadow-strong)] sm:min-h-[40rem] sm:p-6">
      <div className="landing-gradient-wash" />
      <ConnectionLines />

      <div className="trip-card absolute left-5 top-6 w-[17rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-5 shadow-[0_22px_60px_var(--landing-shadow)] backdrop-blur-sm sm:left-8 sm:top-9 sm:w-[20rem]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="landing-eyebrow">Weekend in Goa</p>
            <p className="mt-3 text-3xl font-black landing-number">{INR}27,440</p>
            <p className="mt-2 text-sm text-[var(--landing-muted)]">Total shared spend</p>
          </div>
          <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-success-soft)] text-[var(--landing-success)]">
            <WalletCards className="size-5" />
          </span>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2">
          {["Rent", "Food", "Cabs"].map((item, index) => (
            <span
              key={item}
              className="rounded-md border border-[var(--landing-border)] bg-[var(--landing-card)] px-2 py-2 text-center text-xs font-bold text-[var(--landing-muted)]"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="receipt-card absolute right-4 top-24 w-[15rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-elevated)] p-4 shadow-[0_18px_55px_var(--landing-shadow)] sm:right-8">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-[var(--landing-warning-soft)] text-[var(--landing-warning)]">
            <ReceiptText className="size-5" />
          </span>
          <div>
            <p className="text-sm font-black">Dinner at Bay 12</p>
            <p className="text-xs text-[var(--landing-muted)]">Split equally with 6 people</p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--landing-card)]">
          <div
            className="fill-track h-full rounded-full bg-[var(--landing-warning)]"
            style={{ width: "76%" }}
          />
        </div>
      </div>

      <div className="payout-card absolute bottom-8 left-6 w-[18rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-4 shadow-[0_24px_70px_var(--landing-shadow)] backdrop-blur-sm sm:left-14 sm:w-[22rem]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="landing-eyebrow">Settle in two payments</p>
            <p className="mt-2 text-2xl font-black landing-number">You receive {INR}2,480</p>
          </div>
          <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-success-soft)] text-[var(--landing-success)]">
            <CheckCircle2 className="size-5" />
          </span>
        </div>
        <div className="mt-5 space-y-3">
          <PaymentRow from="Riya" amount={1680} />
          <PaymentRow from="Kabir" amount={800} />
        </div>
      </div>

      <div className="health-card absolute bottom-28 right-5 hidden w-[12rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-4 shadow-[0_18px_50px_var(--landing-shadow)] sm:block">
        <p className="landing-eyebrow">Balance health</p>
        <div className="mt-4 flex items-end gap-2">
          {[42, 58, 35, 74, 64].map((height, index) => (
            <span
              key={height}
              className="w-full rounded-sm bg-[var(--landing-success)]"
              style={{ height, "--i": index }}
            />
          ))}
        </div>
      </div>

      <div className="rupee-card absolute right-9 top-1/2 grid size-14 place-items-center rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] text-3xl font-black text-[var(--landing-success)] shadow-[0_18px_48px_var(--landing-shadow)]">
        {INR}
      </div>
    </div>
  );
}

function PaymentRow({ from, amount }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-[var(--landing-card)] px-3 py-2">
      <span className="text-sm font-semibold text-[var(--landing-muted)]">{from} pays you</span>
      <span className="landing-number text-sm font-black">
        {INR}
        {amount.toLocaleString("en-IN")}
      </span>
    </div>
  );
}

function ConnectionLines() {
  return (
    <svg
      className="absolute inset-0 h-full w-full text-[var(--landing-success)]"
      viewBox="0 0 600 640"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M110 140 C240 90 330 128 430 196"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="6 10"
        style={{ opacity: 0.44 }}
      />
      <path
        d="M190 450 C288 370 360 384 480 308"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="6 10"
        style={{ opacity: 0.34 }}
      />
      <path
        className="payment-trail"
        d="M462 236 C374 318 314 374 270 488"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="8"
        pathLength="100"
        strokeDasharray="0.1 101"
      />
      <path
        d="M462 236 C374 318 314 374 270 488"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="5 9"
        style={{ opacity: 0.28 }}
      />
    </svg>
  );
}

function AboutSection() {
  const paragraph =
    "Managing shared expenses should be effortless. SplitMate automatically tracks spending, calculates who owes whom, simplifies settlements and keeps every group perfectly balanced. Whether you're planning a trip, sharing rent, splitting office lunches or managing hostel expenses, SplitMate removes the awkward math.";

  return (
    <section className="landing-section px-5 sm:px-7">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
        <div className="max-w-xl">
          <p className="landing-eyebrow">About SplitMate</p>
          <h2 className="mt-4 text-4xl font-black leading-tight text-[var(--landing-text)] sm:text-6xl">
            Split smarter.
            <br />
            <span className="instrument-serif font-normal text-[var(--landing-success)]">
              Not harder.
            </span>
          </h2>
        </div>
        <div className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-6 shadow-[0_18px_70px_var(--landing-shadow)] sm:p-8">
          <p className="text-base leading-8 text-[var(--landing-muted)] sm:text-lg">{paragraph}</p>
        </div>
      </div>
    </section>
  );
}

function Friends() {
  return (
    <div className="sample-friends" aria-hidden="true">
      {["M", "K", "R", "A"].map((letter, i) => (
        <span key={letter} style={{ "--i": i }}>
          {letter}
        </span>
      ))}
    </div>
  );
}

function FeaturesSection() {
  const [selected, choose] = useState(0);
  const demo = featureGroups[selected];
  return (
    <section id="features" className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Features"
          title="One trip, every"
          accent="expense."
          body="Explore a weekend in Goa, from the first booking to the last payment."
        />
        <div className="feature-explorer">
          <div className="feature-choices" role="group" aria-label="Explore features">
            {featureGroups.map(({ title, short, icon: Icon, body }, i) => (
              <button
                type="button"
                key={title}
                aria-pressed={i === selected}
                aria-controls="trip-sample"
                onClick={() => choose(i)}
              >
                <span className="sample-icon">
                  <Icon size={21} />
                </span>
                <span className="feature-copy">
                  <strong>{title}</strong>
                  {body}
                </span>
                <span className="feature-short">{short}</span>
                <ArrowRight className="choice-arrow" size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
          <article id="trip-sample" className="trip-sample" aria-live="polite" aria-atomic="true">
            <div className="sample-head">
              <h3>Goa weekend</h3>
              <Friends />
            </div>
            <div key={demo.short} className="sample-content">
              <div className="sample-summary">
                <div>
                  <span className="landing-eyebrow">{demo.label}</span>
                  <strong className="landing-number">{demo.value}</strong>
                </div>
                <span>{demo.note}</span>
              </div>
              <ul>
                {demo.rows.map(([name, detail, value, Icon, percent], i) => (
                  <li key={name} style={{ "--i": i }}>
                    <span className="sample-icon">
                      <Icon size={17} />
                    </span>
                    <div>
                      <strong>{name}</strong>
                      <small>{detail}</small>
                    </div>
                    {percent && (
                      <span className="sample-meter">
                        <i style={{ width: percent + "%" }} />
                      </span>
                    )}
                    <strong className="landing-number">{value}</strong>
                  </li>
                ))}
              </ul>
              <p className="feature-short">{demo.body}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="How it works"
          title="From first bill to"
          accent="all settled."
          body="Here’s how four friends split a dinner in Goa."
        />
        <div className="step-grid">
          {workSteps.map(({ title, body, icon: Icon }, i) => (
            <article key={title} style={{ "--step": i }}>
              <div className="step-scene" aria-hidden="true">
                {i === 0 && (
                  <div className="step-ticket">
                    <Icon size={22} />
                    <strong>Goa weekend</strong>
                    <span>INR</span>
                  </div>
                )}
                {i === 1 && (
                  <>
                    <Friends />
                    <strong>4 members</strong>
                  </>
                )}
                {i === 2 && (
                  <div className="step-receipt">
                    <span>
                      Dinner <b>₹1,200</b>
                    </span>
                    <span>
                      4 friends <b>₹300 each</b>
                    </span>
                  </div>
                )}
                {i === 3 && (
                  <>
                    <Icon size={46} strokeWidth={1.6} />
                    <strong>All settled</strong>
                  </>
                )}
              </div>
              <div className="step-copy">
                <span className="landing-eyebrow">Step 0{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function UseCasesSection() {
  return (
    <section className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Who it’s for"
          title="For every"
          accent="group."
          body="Keep a separate running total for each trip, household or occasion."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map((item, index) => (
            <UseCaseCard key={item.title} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function UseCaseCard({ item, index }) {
  const Icon = item.icon;
  const tones = [
    "text-[var(--landing-success)] bg-[var(--landing-success-soft)]",
    "text-[var(--landing-warning)] bg-[var(--landing-warning-soft)]",
    "text-[var(--landing-danger)] bg-[var(--landing-danger-soft)]",
  ];

  return (
    <article className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-[0_14px_45px_var(--landing-shadow)]">
      <span className={`grid size-12 place-items-center rounded-lg ${tones[index % tones.length]}`}>
        <Icon className="size-5" />
      </span>
      <h3 className="mt-6 text-xl font-black">{item.title}</h3>
      <p className="mt-3 text-sm leading-6 text-[var(--landing-muted)]">{item.detail}</p>
    </article>
  );
}

function DashboardPreview({ chartTheme }) {
  const lineChartData = useMemo(
    () => ({
      labels: lineData.labels,
      datasets: [
        {
          data: lineData.values,
          borderColor: chartTheme.line,
          backgroundColor: chartTheme.fill,
          pointBackgroundColor: chartTheme.line,
          pointBorderColor: chartTheme.line,
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 5,
          tension: 0.42,
          fill: true,
        },
      ],
    }),
    [chartTheme],
  );

  const doughnutData = useMemo(
    () => ({
      labels: categoryData.map((item) => item.label),
      datasets: [
        {
          data: categoryData.map((item) => item.value),
          backgroundColor: categoryData.map((item) => item.color),
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    }),
    [],
  );

  const lineOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          backgroundColor: chartTheme.tooltip,
          callbacks: {
            label: (item) => `${INR}${Number(item.raw).toLocaleString("en-IN")}`,
          },
        },
      },
      scales: {
        y: {
          border: { display: false },
          grid: { color: chartTheme.grid },
          ticks: {
            color: chartTheme.text,
            callback: (value) => `${INR}${Number(value) / 1000}k`,
          },
        },
        x: {
          border: { display: false },
          grid: { display: false },
          ticks: { color: chartTheme.text, maxRotation: 0 },
        },
      },
    }),
    [chartTheme],
  );

  const doughnutOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "74%",
      animation: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          displayColors: false,
          backgroundColor: chartTheme.tooltip,
          callbacks: {
            label: (item) => `${item.label}: ${item.raw}%`,
          },
        },
      },
    }),
    [chartTheme],
  );

  return (
    <section id="dashboard-preview" className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Dashboard Preview"
          title="Your trip at a"
          accent="glance."
          body="See what you paid, what you owe and which expenses add up."
        />
        <div className="dashboard-sample overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] shadow-[0_30px_110px_var(--landing-shadow-strong)]">
          <div className="flex flex-col gap-4 border-b border-[var(--landing-border)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="landing-eyebrow">SplitMate dashboard</p>
              <h3 className="mt-2 text-2xl font-black">Goa Trip, June</h3>
            </div>
            <div className="flex gap-2">
              <span className="rounded-md bg-[var(--landing-success-soft)] px-3 py-2 text-xs font-black text-[var(--landing-success)]">
                Balanced 78%
              </span>
              <span className="rounded-md bg-[var(--landing-card)] px-3 py-2 text-xs font-black text-[var(--landing-muted)]">
                8 members
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 xl:grid-cols-[minmax(0,1.32fr)_minmax(20rem,.68fr)]">
            <div className="min-w-0 space-y-4">
              <div className="landing-metrics grid gap-3 grid-cols-2 lg:grid-cols-4">
                <MetricPanel label="Total Spending" value={72480} />
                <MetricPanel label="You Paid" value={38250} />
                <MetricPanel label="You Owe" value={2140} tone="danger" />
                <MetricPanel label="You Receive" value={4680} tone="success" />
              </div>
              <div className="landing-dashboard-panel p-5">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-black">Monthly Spending</h4>
                    <p className="mt-1 text-sm text-[var(--landing-muted)]">
                      Shared group spend over the last six months.
                    </p>
                  </div>
                  <TrendingUp className="size-5 text-[var(--landing-success)]" />
                </div>
                <div className="landing-chart-box relative h-64">
                  <Chart data={lineChartData} options={lineOptions} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="landing-dashboard-panel p-5">
                  <h4 className="font-black">Recent Expenses</h4>
                  <div className="mt-5 space-y-3">
                    {recentExpenses.map((expense) => (
                      <div
                        key={expense.label}
                        className="flex items-center justify-between gap-4 rounded-md bg-[var(--landing-card)] px-3 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 place-items-center rounded-md bg-[var(--landing-elevated)] text-[var(--landing-success)]">
                            <ReceiptText className="size-4" />
                          </span>
                          <div>
                            <p className="text-sm font-black">{expense.label}</p>
                            <p className="text-xs text-[var(--landing-muted)]">{expense.meta}</p>
                          </div>
                        </div>
                        <span className="landing-number text-sm font-black">
                          {INR}
                          {expense.amount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="landing-dashboard-panel p-5">
                  <h4 className="font-black">Settlement Suggestions</h4>
                  <div className="mt-5 space-y-3">
                    {settlements.map((settlement) => (
                      <div
                        key={`${settlement.from}-${settlement.to}`}
                        className="rounded-md border border-[var(--landing-border)] bg-[var(--landing-card)] p-3"
                      >
                        <p className="text-sm font-black">
                          {settlement.from} to {settlement.to}
                        </p>
                        <p className="mt-1 landing-number text-sm text-[var(--landing-muted)]">
                          {INR}
                          {settlement.amount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="landing-dashboard-panel p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-black">Category Breakdown</h4>
                    <p className="mt-1 text-sm text-[var(--landing-muted)]">
                      Where the shared money went.
                    </p>
                  </div>
                  <ChartPie className="size-5 text-[var(--landing-warning)]" />
                </div>
                <div className="mt-6 h-56 relative">
                  <Chart donut data={doughnutData} options={doughnutOptions} />
                </div>
                <div className="mt-5 grid gap-2">
                  {categoryData.map((item) => (
                    <div key={item.label} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-[var(--landing-muted)]">
                        <i
                          className="size-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                      </span>
                      <span className="font-black">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="landing-dashboard-panel p-5">
                <p className="landing-eyebrow">Personal balance insights</p>
                <p className="mt-4 text-4xl font-black landing-number">
                  +{INR}
                  <Counter value={2540} />
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--landing-muted)]">
                  You are net positive after three suggested payments.
                </p>
                <div className="mt-5 flex items-center gap-3 rounded-md bg-[var(--landing-success-soft)] p-3 text-sm font-black text-[var(--landing-text)]">
                  <CheckCircle2 className="size-4" />
                  Minimum transactions found
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MetricPanel({ label, value, tone = "default" }) {
  return (
    <div className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-4">
      <p className="landing-eyebrow">{label}</p>
      <p
        className={`mt-4 text-2xl font-black landing-number ${
          tone === "success"
            ? "text-[var(--landing-success)]"
            : tone === "danger"
              ? "text-[var(--landing-danger)]"
              : "text-[var(--landing-text)]"
        }`}
      >
        {INR}
        <Counter value={value} />
      </p>
    </div>
  );
}

function TestimonialsSection() {
  return (
    <section className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <SectionIntro eyebrow="Testimonials" title="In their" accent="words." />
        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((item) => (
            <article
              key={item.quote}
              className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-6 shadow-[0_14px_50px_var(--landing-shadow)]"
            >
              <div
                className="flex gap-1 text-[var(--landing-warning)]"
                role="img"
                aria-label="5 stars"
              >
                {Array.from({ length: 5 }).map((_, index) => (
                  <StarMark key={index} />
                ))}
              </div>
              <p className="mt-6 text-xl font-black leading-8">"{item.quote}"</p>
              <div className="mt-8 border-t border-[var(--landing-border)] pt-4">
                <p className="font-black">{item.person}</p>
                <p className="text-sm text-[var(--landing-muted)]">{item.detail}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StarMark() {
  return (
    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 1.7 12.35 7l5.77.6-4.31 3.88 1.22 5.67L10 14.22l-5.03 2.93 1.22-5.67L1.88 7.6 7.65 7 10 1.7Z" />
    </svg>
  );
}

function FinalCtaSection() {
  return (
    <section id="contact" className="landing-section px-5 sm:px-7">
      <div className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] px-6 py-12 shadow-[0_28px_100px_var(--landing-shadow-strong)] sm:px-10 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <Friends />
            <p className="landing-eyebrow justify-center">Contact</p>
            <h2 className="mt-5 text-4xl font-black leading-tight sm:text-6xl">
              Ready to{" "}
              <em className="instrument-serif font-normal text-[var(--landing-success)]">split?</em>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[var(--landing-muted)]">
              Start a group, or get in touch if you have a question.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <CtaLink to="/signup" icon={ArrowRight}>
                Get Started
              </CtaLink>
              <CtaLink href="mailto:hello@splitmate.app" variant="secondary" icon={Mail}>
                Email us
              </CtaLink>
              <CtaLink href="#dashboard-preview" variant="ghost" icon={LayoutDashboard}>
                Demo
              </CtaLink>
            </div>
          </div>
        </div>

        <footer className="mt-10 flex flex-col gap-5 border-t border-[var(--landing-border)] pt-8 text-sm text-[var(--landing-muted)] md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-black text-[var(--landing-text)]">SplitMate</p>
            <p className="mt-1">Smart Expense Splitter for friends, homes and teams.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a className="landing-footer-link" href="mailto:hello@splitmate.app">
              <Mail className="size-4" />
              Contact
            </a>
            <a className="landing-footer-link" href={githubUrl} target="_blank" rel="noreferrer">
              <Github className="size-4" />
              GitHub
            </a>
            <Link className="landing-footer-link" to="/login">
              Sign in
            </Link>
          </div>
        </footer>
      </div>
    </section>
  );
}

function SectionIntro({ eyebrow, title, accent, body }) {
  return (
    <div className="section-intro">
      <p className="landing-eyebrow">{eyebrow}</p>
      <h2>
        {title} <em className="instrument-serif">{accent}</em>
      </h2>
      {body && <p>{body}</p>}
    </div>
  );
}

function Counter({ value, prefix = "", suffix = "" }) {
  const label = prefix + value.toLocaleString("en-IN") + suffix;
  return (
    <span className="rolling-total">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        {Array.from(label, (char, i) =>
          /[0-9]/.test(char) ? (
            <span key={i} className="digit">
              <span style={{ "--i": i }}>{char}</span>
            </span>
          ) : (
            char
          ),
        )}
      </span>
    </span>
  );
}
function CtaLink({
  to,
  href,
  children,
  icon: Icon,
  variant = "primary",
  size = "md",
  external = false,
}) {
  const base =
    "landing-cta inline-flex items-center justify-center gap-2 rounded-lg font-black transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--landing-success)]";
  const sizes = size === "sm" ? "min-h-10 px-4 text-sm" : "min-h-12 px-5 text-sm";
  const variants = {
    primary:
      "bg-[var(--landing-text)] text-[var(--landing-bg)] shadow-[0_18px_48px_var(--landing-shadow)] hover:bg-[var(--landing-success)] hover:text-white dark:hover:text-[#050505]",
    secondary:
      "border border-[var(--landing-border)] bg-[var(--landing-surface)] text-[var(--landing-text)] hover:bg-[var(--landing-card)]",
    ghost: "bg-[var(--landing-card)] text-[var(--landing-text)] hover:bg-[var(--landing-elevated)]",
  };

  const className = `${base} ${sizes} ${variants[variant]}`;
  const content = (
    <>
      <span>{children}</span>
      {Icon ? <Icon className="size-4" /> : null}
    </>
  );

  return (
    <span className="inline-flex">
      {to ? (
        <Link to={to} className={className}>
          {content}
        </Link>
      ) : (
        <a
          href={href}
          className={className}
          target={external ? "_blank" : undefined}
          rel={external ? "noreferrer" : undefined}
        >
          {content}
        </a>
      )}
    </span>
  );
}
