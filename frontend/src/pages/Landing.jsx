import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { motion, useInView, useScroll, useTransform } from "motion/react";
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
  UserPlus,
  Users,
  Utensils,
  WalletCards,
  Zap,
} from "lucide-react";
import { useTheme } from "../providers/theme";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
);

const INR = "\u20B9";
const githubUrl = "https://github.com/JAINIKBHANDARI/SplitMate";
const easeOut = [0.16, 1, 0.3, 1];

const navItems = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Dashboard", href: "#dashboard-preview" },
  { label: "Contact", href: "#contact" },
];

const featureGroups = [
  {
    number: "01",
    title: "Smart Expense Tracking",
    items: [
      "Create unlimited groups",
      "Add members instantly",
      "Record expenses in seconds",
      "Equal and custom splits",
    ],
    icon: ReceiptText,
  },
  {
    number: "02",
    title: "Automatic Settlements",
    items: [
      "Know who owes whom",
      "Smart settlement suggestions",
      "Minimum transactions",
      "Live balance updates",
    ],
    icon: Zap,
  },
  {
    number: "03",
    title: "Analytics Dashboard",
    items: [
      "Monthly summaries",
      "Category spending",
      "Interactive charts",
      "Personal balance insights",
    ],
    icon: BarChart3,
  },
];

const workSteps = [
  {
    step: "Step 1",
    title: "Create Group",
    body: "Create groups for trips, roommates, office teams or couples.",
    icon: Users,
  },
  {
    step: "Step 2",
    title: "Add Members",
    body: "Invite users or simply add people by name. Guest members stay represented.",
    icon: UserPlus,
  },
  {
    step: "Step 3",
    title: "Add Expenses",
    body: "Select who paid, who participated, and the split method that fits the moment.",
    icon: ReceiptText,
  },
  {
    step: "Step 4",
    title: "Settle Up",
    body: "SplitMate calculates the minimum number of payments required.",
    icon: CheckCircle2,
  },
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

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const revealVariants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: easeOut },
  },
};

export default function Landing() {
  const { resolvedTheme, themePreference, setThemePreference } = useTheme();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.28], [0, -56]);
  const visualY = useTransform(scrollYProgress, [0, 0.32], [0, 74]);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0.36]);

  const chartTheme = useMemo(
    () => ({
      text: resolvedTheme === "dark" ? "#9A9A9A" : "#626262",
      grid:
        resolvedTheme === "dark"
          ? "rgba(255,255,255,.08)"
          : "rgba(20,20,20,.08)",
      tooltip: resolvedTheme === "dark" ? "#212121" : "#151515",
      line: resolvedTheme === "dark" ? "#8BE9A8" : "#13795d",
      fill:
        resolvedTheme === "dark"
          ? "rgba(139,233,168,.15)"
          : "rgba(19,121,93,.12)",
    }),
    [resolvedTheme],
  );

  return (
    <motion.div
      className="landing-page min-h-screen overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: easeOut }}
    >
      <LandingBackground opacity={glowOpacity} />
      <LandingHeader
        themePreference={themePreference}
        setThemePreference={setThemePreference}
      />
      <main className="relative z-10">
        <HeroSection heroY={heroY} visualY={visualY} />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <UseCasesSection />
        <DashboardPreview chartTheme={chartTheme} />
        <TestimonialsSection />
        <FinalCtaSection />
      </main>
    </motion.div>
  );
}

function LandingBackground({ opacity }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div className="landing-ambient" style={{ opacity }} />
      <div className="landing-grid" />
      <div className="landing-noise" />
    </div>
  );
}

function LandingHeader({ themePreference, setThemePreference }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--landing-border)] bg-[var(--landing-header)] backdrop-blur-2xl">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-7">
        <a href="#home" className="flex items-center gap-3" aria-label="SplitMate home">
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
        <div className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--landing-muted)] transition hover:bg-[var(--landing-card)] hover:text-[var(--landing-text)]"
            >
              {item.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <ThemeSwitch
            preference={themePreference}
            onChange={setThemePreference}
          />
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
        <motion.button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={preference === value}
          title={label}
          onClick={() => onChange(value)}
          whileTap={{ scale: 0.94 }}
          className={`grid size-8 place-items-center rounded-md transition ${
            preference === value
              ? "bg-[var(--landing-elevated)] text-[var(--landing-text)]"
              : "text-[var(--landing-muted)] hover:text-[var(--landing-text)]"
          }`}
        >
          <Icon className="size-4" />
        </motion.button>
      ))}
    </div>
  );
}

function HeroSection({ heroY, visualY }) {
  return (
    <section
      id="home"
      className="landing-section px-5 pb-20 pt-32 sm:px-7 sm:pb-28 sm:pt-40"
    >
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[minmax(0,.94fr)_minmax(25rem,1.06fr)]"
      >
        <motion.div variants={revealVariants} style={{ y: heroY }}>
          <motion.p
            variants={revealVariants}
            className="landing-eyebrow inline-flex items-center gap-2 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] px-3 py-2 shadow-[0_12px_36px_var(--landing-shadow)]"
          >
            <Sparkles className="size-3.5 text-[var(--landing-success)]" />
            SplitMate - Smart Expense Splitter
          </motion.p>
          <SplitMateTitle />
          <motion.p
            variants={revealVariants}
            className="mt-7 max-w-2xl text-base leading-8 text-[var(--landing-muted)] sm:text-lg"
          >
            SplitMate helps friends, roommates, couples, travelers and teams
            split expenses effortlessly. Create groups, add members, record who
            paid, automatically calculate balances and settle debts without
            spreadsheets or confusing math.
          </motion.p>
          <motion.div
            variants={revealVariants}
            className="mt-8 flex flex-col gap-3 sm:flex-row"
          >
            <CtaLink to="/signup" icon={ArrowRight}>
              Get Started
            </CtaLink>
            <CtaLink href="#dashboard-preview" variant="secondary" icon={LayoutDashboard}>
              View Demo
            </CtaLink>
          </motion.div>
          <motion.div
            variants={containerVariants}
            className="mt-10 grid max-w-xl grid-cols-3 gap-3"
          >
            <HeroStat label="tracked" value={184200} prefix={INR} />
            <HeroStat label="groups" value={128} suffix="+" />
            <HeroStat label="fewer transfers" value={64} suffix="%" />
          </motion.div>
        </motion.div>

        <motion.div variants={revealVariants} style={{ y: visualY }}>
          <HeroVisual />
        </motion.div>
      </motion.div>
    </section>
  );
}

function SplitMateTitle() {
  const letters = "SplitMate".split("");

  return (
    <motion.h1
      variants={containerVariants}
      aria-label="SplitMate"
      className="mt-7 flex flex-wrap items-end text-6xl font-black leading-none text-[var(--landing-text)] sm:text-8xl"
    >
      {letters.map((letter, index) => (
        <span key={`${letter}-${index}`} className="overflow-hidden pb-2">
          <motion.span
            aria-hidden="true"
            className="inline-block"
            initial={{ y: "105%", rotate: index % 2 ? 3 : -3 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{
              delay: 0.08 + index * 0.045,
              duration: 0.82,
              ease: easeOut,
            }}
          >
            {letter}
          </motion.span>
        </span>
      ))}
      <motion.sup
        aria-hidden="true"
        className="ml-2 self-start text-4xl text-[var(--landing-success)] sm:text-6xl"
        initial={{ scale: 0, rotate: -45, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ delay: 0.62, duration: 0.65, ease: easeOut }}
      >
        *
      </motion.sup>
    </motion.h1>
  );
}

function HeroStat({ label, value, prefix = "", suffix = "" }) {
  return (
    <motion.div
      variants={revealVariants}
      layout
      className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-3 shadow-[0_14px_34px_var(--landing-shadow)]"
    >
      <p className="landing-number text-lg font-black text-[var(--landing-text)] sm:text-xl">
        <AnimatedCounter
          value={value}
          prefix={prefix}
          suffix={suffix}
          startOnMount
        />
      </p>
      <p className="mt-1 text-xs font-semibold text-[var(--landing-muted)]">
        {label}
      </p>
    </motion.div>
  );
}

function HeroVisual() {
  return (
    <div className="landing-hero-visual relative min-h-[34rem] overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-4 shadow-[0_28px_90px_var(--landing-shadow-strong)] sm:min-h-[40rem] sm:p-6">
      <motion.div
        className="landing-gradient-wash"
        animate={{ rotate: 360 }}
        transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
      />
      <ConnectionLines />
      <ParticleField />

      <motion.div
        className="absolute left-5 top-6 w-[17rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-5 shadow-[0_22px_60px_var(--landing-shadow)] backdrop-blur-xl sm:left-8 sm:top-9 sm:w-[20rem]"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ y: -12, scale: 1.015 }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="landing-eyebrow">Weekend in Goa</p>
            <p className="mt-3 text-3xl font-black landing-number">
              {INR}27,440
            </p>
            <p className="mt-2 text-sm text-[var(--landing-muted)]">
              Total shared spend
            </p>
          </div>
          <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-success-soft)] text-[var(--landing-success)]">
            <WalletCards className="size-5" />
          </span>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2">
          {["Rent", "Food", "Cabs"].map((item, index) => (
            <motion.span
              key={item}
              className="rounded-md border border-[var(--landing-border)] bg-[var(--landing-card)] px-2 py-2 text-center text-xs font-bold text-[var(--landing-muted)]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + index * 0.12 }}
            >
              {item}
            </motion.span>
          ))}
        </div>
      </motion.div>

      <motion.div
        className="absolute right-4 top-24 w-[15rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-elevated)] p-4 shadow-[0_18px_55px_var(--landing-shadow)] sm:right-8"
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ y: 8, scale: 1.02 }}
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-[var(--landing-warning-soft)] text-[var(--landing-warning)]">
            <ReceiptText className="size-5" />
          </span>
          <div>
            <p className="text-sm font-black">Dinner at Bay 12</p>
            <p className="text-xs text-[var(--landing-muted)]">
              Split equally with 6 people
            </p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--landing-card)]">
          <motion.div
            className="h-full rounded-full bg-[var(--landing-warning)]"
            initial={{ width: "0%" }}
            animate={{ width: "76%" }}
            transition={{ duration: 1.2, delay: 0.4, ease: easeOut }}
          />
        </div>
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-6 w-[18rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-4 shadow-[0_24px_70px_var(--landing-shadow)] backdrop-blur-xl sm:left-14 sm:w-[22rem]"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ y: 4, scale: 1.015 }}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="landing-eyebrow">Settle in two payments</p>
            <p className="mt-2 text-2xl font-black landing-number">
              You receive {INR}2,480
            </p>
          </div>
          <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-success-soft)] text-[var(--landing-success)]">
            <CheckCircle2 className="size-5" />
          </span>
        </div>
        <div className="mt-5 space-y-3">
          <PaymentRow from="Riya" amount={1680} />
          <PaymentRow from="Kabir" amount={800} />
        </div>
      </motion.div>

      <motion.div
        className="absolute bottom-28 right-5 hidden w-[12rem] rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-4 shadow-[0_18px_50px_var(--landing-shadow)] sm:block"
        animate={{ x: [0, 8, 0], y: [0, -8, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <p className="landing-eyebrow">Balance health</p>
        <div className="mt-4 flex items-end gap-2">
          {[42, 58, 35, 74, 64].map((height, index) => (
            <motion.span
              key={height}
              className="w-full rounded-sm bg-[var(--landing-success)]"
              initial={{ height: 0 }}
              animate={{ height }}
              transition={{ duration: 0.8, delay: 0.4 + index * 0.08 }}
            />
          ))}
        </div>
      </motion.div>

      <motion.div
        className="absolute right-9 top-1/2 grid size-14 place-items-center rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] text-3xl font-black text-[var(--landing-success)] shadow-[0_18px_48px_var(--landing-shadow)]"
        animate={{ rotate: [0, 8, -4, 0], y: [0, -8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      >
        {INR}
      </motion.div>
    </div>
  );
}

function PaymentRow({ from, amount }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-[var(--landing-card)] px-3 py-2">
      <span className="text-sm font-semibold text-[var(--landing-muted)]">
        {from} pays you
      </span>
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
      <motion.path
        d="M110 140 C240 90 330 128 430 196"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="6 10"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.44 }}
        transition={{ duration: 1.4, delay: 0.4, ease: easeOut }}
      />
      <motion.path
        d="M190 450 C288 370 360 384 480 308"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="6 10"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.34 }}
        transition={{ duration: 1.6, delay: 0.7, ease: easeOut }}
      />
      <motion.path
        d="M462 236 C374 318 314 374 270 488"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="5 9"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.28 }}
        transition={{ duration: 1.8, delay: 0.9, ease: easeOut }}
      />
    </svg>
  );
}

function ParticleField() {
  const particles = [
    [12, 20, 0],
    [78, 16, 1.2],
    [88, 36, 0.6],
    [20, 62, 1.5],
    [52, 52, 0.4],
    [72, 78, 1],
    [35, 84, 0.2],
    [8, 76, 1.7],
  ];

  return (
    <>
      {particles.map(([left, top, delay], index) => (
        <span
          key={index}
          className="landing-particle"
          style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}
        />
      ))}
    </>
  );
}

function AboutSection() {
  const paragraph =
    "Managing shared expenses should be effortless. SplitMate automatically tracks spending, calculates who owes whom, simplifies settlements and keeps every group perfectly balanced. Whether you're planning a trip, sharing rent, splitting office lunches or managing hostel expenses, SplitMate removes the awkward math.";

  return (
    <section className="landing-section px-5 py-20 sm:px-7 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
        <Reveal className="max-w-xl">
          <p className="landing-eyebrow">About SplitMate</p>
          <h2 className="mt-4 text-4xl font-black leading-tight text-[var(--landing-text)] sm:text-6xl">
            <PullUpWords text="Split smarter." />
            <br />
            <span className="instrument-serif font-normal text-[var(--landing-success)]">
              <PullUpWords text="Not harder." />
            </span>
          </h2>
        </Reveal>
        <div className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-6 shadow-[0_18px_70px_var(--landing-shadow)] sm:p-8">
          <CharacterReveal
            text={paragraph}
            className="text-base leading-8 text-[var(--landing-muted)] sm:text-lg"
          />
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section
      id="features"
      className="landing-section px-5 py-20 sm:px-7 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Features"
          title="Expense sharing that feels quietly intelligent."
          body="Every interaction is designed around real shared spending, from the first group invite to the final settlement."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="mt-12 grid gap-4 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)]"
        >
          <motion.article
            variants={revealVariants}
            layout
            whileHover={{ y: -6 }}
            className="relative min-h-[28rem] overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-5 shadow-[0_18px_65px_var(--landing-shadow)]"
          >
            <FeatureVisual />
            <div className="absolute inset-x-5 bottom-5 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-5 backdrop-blur-xl">
              <p className="landing-eyebrow">Live ledger</p>
              <h3 className="mt-3 text-3xl font-black leading-tight">
                Every expense.
                <br />
                One place.
              </h3>
            </div>
          </motion.article>
          <motion.div
            variants={containerVariants}
            className="grid gap-4 md:grid-cols-3 lg:grid-cols-1"
          >
            {featureGroups.map((feature) => (
              <FeatureCard key={feature.title} feature={feature} />
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

function FeatureVisual() {
  const cards = [
    { title: "Rent", amount: 24000, x: "8%", y: "18%", tone: "success" },
    { title: "Dinner", amount: 3280, x: "42%", y: "10%", tone: "warning" },
    { title: "Taxi", amount: 960, x: "28%", y: "48%", tone: "danger" },
  ];

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,var(--landing-success-soft),transparent_32%),radial-gradient(circle_at_82%_72%,var(--landing-warning-soft),transparent_30%)]" />
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          className="absolute w-44 rounded-lg border border-[var(--landing-border)] bg-[var(--landing-glass)] p-4 shadow-[0_16px_42px_var(--landing-shadow)] backdrop-blur-xl"
          style={{ left: card.x, top: card.y }}
          animate={{ y: [0, index % 2 ? 12 : -12, 0] }}
          transition={{
            duration: 6 + index,
            repeat: Infinity,
            ease: "easeInOut",
            delay: index * 0.4,
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className={`grid size-9 place-items-center rounded-md ${
                card.tone === "success"
                  ? "bg-[var(--landing-success-soft)] text-[var(--landing-success)]"
                  : card.tone === "warning"
                    ? "bg-[var(--landing-warning-soft)] text-[var(--landing-warning)]"
                    : "bg-[var(--landing-danger-soft)] text-[var(--landing-danger)]"
              }`}
            >
              <ReceiptText className="size-4" />
            </span>
            <span className="landing-number text-xs font-black">
              {INR}
              {card.amount.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="mt-4 text-sm font-black">{card.title}</p>
          <div className="mt-3 h-1.5 rounded-full bg-[var(--landing-card)]">
            <motion.div
              className="h-full rounded-full bg-[var(--landing-success)]"
              initial={{ width: "16%" }}
              whileInView={{ width: `${52 + index * 14}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 + index * 0.1 }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function FeatureCard({ feature }) {
  const Icon = feature.icon;

  return (
    <motion.article
      variants={revealVariants}
      layout
      whileHover={{ y: -6 }}
      className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-[0_16px_50px_var(--landing-shadow)]"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="text-sm font-black text-[var(--landing-muted)]">
          {feature.number}
        </span>
        <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-elevated)] text-[var(--landing-success)]">
          <Icon className="size-5" />
        </span>
      </div>
      <h3 className="mt-8 text-2xl font-black leading-tight">{feature.title}</h3>
      <ul className="mt-7 space-y-3">
        {feature.items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-sm text-[var(--landing-muted)]">
            <Check className="mt-0.5 size-4 shrink-0 text-[var(--landing-success)]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </motion.article>
  );
}

function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="landing-section px-5 py-20 sm:px-7 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="How SplitMate Works"
          title="Four calm steps from shared cost to settled balance."
          body="SplitMate keeps the flow understandable for new groups, guest members and repeated plans."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          {workSteps.map((item) => (
            <StepCard key={item.title} item={item} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function StepCard({ item }) {
  const Icon = item.icon;

  return (
    <motion.article
      variants={revealVariants}
      layout
      whileHover={{ y: -7 }}
      whileTap={{ scale: 0.99 }}
      className="group relative min-h-72 overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-5 shadow-[0_16px_55px_var(--landing-shadow)]"
    >
      <motion.div
        className="absolute inset-x-0 top-0 h-1 bg-[var(--landing-success)]"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: easeOut }}
        style={{ transformOrigin: "left" }}
      />
      <div className="flex items-center justify-between">
        <span className="landing-eyebrow">{item.step}</span>
        <span className="grid size-11 place-items-center rounded-lg bg-[var(--landing-card)] text-[var(--landing-success)] transition group-hover:bg-[var(--landing-success-soft)]">
          <Icon className="size-5" />
        </span>
      </div>
      <h3 className="mt-12 text-2xl font-black">{item.title}</h3>
      <p className="mt-4 text-sm leading-7 text-[var(--landing-muted)]">
        {item.body}
      </p>
    </motion.article>
  );
}

function UseCasesSection() {
  return (
    <section className="landing-section px-5 py-20 sm:px-7 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Real World Use Cases"
          title="Built for the places shared money actually happens."
          body="The same clean SplitMate flow adapts to one dinner, a semester of hostel expenses or a full team offsite."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {useCases.map((item, index) => (
            <UseCaseCard key={item.title} item={item} index={index} />
          ))}
        </motion.div>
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
    <motion.article
      variants={revealVariants}
      layout
      whileHover={{ y: -6 }}
      className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-5 shadow-[0_14px_45px_var(--landing-shadow)]"
    >
      <span
        className={`grid size-12 place-items-center rounded-lg ${tones[index % tones.length]}`}
      >
        <Icon className="size-5" />
      </span>
      <h3 className="mt-6 text-xl font-black">{item.title}</h3>
      <p className="mt-3 text-sm leading-6 text-[var(--landing-muted)]">
        {item.detail}
      </p>
    </motion.article>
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
      animation: { duration: 1200, easing: "easeOutQuart" },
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
      animation: { animateRotate: true, duration: 1200 },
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
    <section
      id="dashboard-preview"
      className="landing-section px-5 py-20 sm:px-7 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Dashboard Preview"
          title="A product surface that makes balances obvious."
          body="Realistic spending summaries, settlement suggestions and category context, shown without a generic admin-template feel."
        />
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.75, ease: easeOut }}
          className="mt-12 overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] shadow-[0_30px_110px_var(--landing-shadow-strong)]"
        >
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

          <div className="grid gap-4 p-4 sm:p-6 xl:grid-cols-[minmax(0,1.32fr)_minmax(20rem,.68fr)]">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricPanel label="Total Spending" value={72480} />
                <MetricPanel label="You Paid" value={38250} />
                <MetricPanel label="You Owe" value={2140} tone="danger" />
                <MetricPanel label="You Receive" value={4680} tone="success" />
              </div>
              <motion.div
                className="landing-dashboard-panel p-5"
                whileHover={{ y: -3 }}
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-black">Monthly Spending</h4>
                    <p className="mt-1 text-sm text-[var(--landing-muted)]">
                      Shared group spend over the last six months.
                    </p>
                  </div>
                  <TrendingUp className="size-5 text-[var(--landing-success)]" />
                </div>
                <div className="landing-chart-box h-64">
                  <Line data={lineChartData} options={lineOptions} />
                </div>
              </motion.div>
              <div className="grid gap-4 lg:grid-cols-2">
                <motion.div
                  className="landing-dashboard-panel p-5"
                  whileHover={{ y: -3 }}
                >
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
                            <p className="text-xs text-[var(--landing-muted)]">
                              {expense.meta}
                            </p>
                          </div>
                        </div>
                        <span className="landing-number text-sm font-black">
                          {INR}
                          {expense.amount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
                <motion.div
                  className="landing-dashboard-panel p-5"
                  whileHover={{ y: -3 }}
                >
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
                </motion.div>
              </div>
            </div>

            <div className="space-y-4">
              <motion.div
                className="landing-dashboard-panel p-5"
                whileHover={{ y: -3 }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-black">Category Breakdown</h4>
                    <p className="mt-1 text-sm text-[var(--landing-muted)]">
                      Where the shared money went.
                    </p>
                  </div>
                  <ChartPie className="size-5 text-[var(--landing-warning)]" />
                </div>
                <div className="mt-6 h-56">
                  <Doughnut data={doughnutData} options={doughnutOptions} />
                </div>
                <div className="mt-5 grid gap-2">
                  {categoryData.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between text-sm"
                    >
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
              </motion.div>
              <motion.div
                className="landing-dashboard-panel p-5"
                whileHover={{ y: -3 }}
              >
                <p className="landing-eyebrow">Personal balance insights</p>
                <p className="mt-4 text-4xl font-black landing-number">
                  +{INR}
                  <AnimatedCounter value={2540} />
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--landing-muted)]">
                  You are net positive after three suggested payments.
                </p>
                <div className="mt-5 flex items-center gap-3 rounded-md bg-[var(--landing-success-soft)] p-3 text-sm font-black text-[var(--landing-success)]">
                  <CheckCircle2 className="size-4" />
                  Minimum transactions found
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function MetricPanel({ label, value, tone = "default" }) {
  return (
    <motion.div
      layout
      whileHover={{ y: -3 }}
      className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-card)] p-4"
    >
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
        <AnimatedCounter value={value} />
      </p>
    </motion.div>
  );
}

function TestimonialsSection() {
  return (
    <section className="landing-section px-5 py-20 sm:px-7 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionIntro
          eyebrow="Testimonials"
          title="The kind of calm people notice."
          body="Subtle product quality matters most when shared money is involved."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="mt-12 grid gap-4 md:grid-cols-3"
        >
          {testimonials.map((item) => (
            <motion.article
              key={item.quote}
              variants={revealVariants}
              whileHover={{ y: -5 }}
              className="rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] p-6 shadow-[0_14px_50px_var(--landing-shadow)]"
            >
              <div className="flex gap-1 text-[var(--landing-warning)]" aria-label="5 stars">
                {Array.from({ length: 5 }).map((_, index) => (
                  <StarMark key={index} />
                ))}
              </div>
              <p className="mt-6 text-xl font-black leading-8">
                "{item.quote}"
              </p>
              <div className="mt-8 border-t border-[var(--landing-border)] pt-4">
                <p className="font-black">{item.person}</p>
                <p className="text-sm text-[var(--landing-muted)]">{item.detail}</p>
              </div>
            </motion.article>
          ))}
        </motion.div>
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
    <section
      id="contact"
      className="landing-section px-5 pb-10 pt-20 sm:px-7 sm:pb-14 sm:pt-28"
    >
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.75, ease: easeOut }}
          className="overflow-hidden rounded-lg border border-[var(--landing-border)] bg-[var(--landing-surface)] px-6 py-12 shadow-[0_28px_100px_var(--landing-shadow-strong)] sm:px-10 sm:py-16"
        >
          <div className="mx-auto max-w-3xl text-center">
            <p className="landing-eyebrow justify-center">Ready when you are</p>
            <h2 className="mt-5 text-4xl font-black leading-tight sm:text-6xl">
              <PullUpWords text="Ready to split expenses smarter?" />
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[var(--landing-muted)]">
              Start with one group, one expense and one clear balance. SplitMate
              handles the math from there.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <CtaLink to="/signup" icon={ArrowRight}>
                Get Started
              </CtaLink>
              <CtaLink href={githubUrl} variant="secondary" icon={Github} external>
                GitHub
              </CtaLink>
              <CtaLink href="#dashboard-preview" variant="ghost" icon={LayoutDashboard}>
                Demo
              </CtaLink>
            </div>
          </div>
        </motion.div>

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

function SectionIntro({ eyebrow, title, body }) {
  return (
    <Reveal className="mx-auto max-w-3xl text-center">
      <p className="landing-eyebrow justify-center">{eyebrow}</p>
      <h2 className="mt-4 text-4xl font-black leading-tight text-[var(--landing-text)] sm:text-6xl">
        <PullUpWords text={title} />
      </h2>
      <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[var(--landing-muted)]">
        {body}
      </p>
    </Reveal>
  );
}

function PullUpWords({ text }) {
  const words = text.split(" ");

  return (
    <span aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="mr-2 inline-block overflow-hidden pb-1">
          <motion.span
            aria-hidden="true"
            className="inline-block"
            initial={{ y: "105%" }}
            whileInView={{ y: "0%" }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{
              duration: 0.68,
              ease: easeOut,
              delay: index * 0.045,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function CharacterReveal({ text, className }) {
  return (
    <motion.p
      aria-label={text}
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.008 } },
      }}
    >
      {text.split("").map((char, index) => (
        <motion.span
          aria-hidden="true"
          key={`${char}-${index}`}
          variants={{
            hidden: { opacity: 0, y: 6 },
            show: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.28, ease: easeOut },
            },
          }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </motion.p>
  );
}

function Reveal({ children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-90px" }}
      transition={{ duration: 0.72, ease: easeOut }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  startOnMount = false,
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [display, setDisplay] = useState(0);
  const shouldAnimate = startOnMount || isInView;

  useEffect(() => {
    if (!shouldAnimate) return undefined;

    let frame = 0;
    let start;
    const duration = 1300;

    const animate = (time) => {
      start ??= time;
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        frame = window.requestAnimationFrame(animate);
      }
    };

    frame = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frame);
  }, [shouldAnimate, value]);

  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display);

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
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
    "inline-flex items-center justify-center gap-2 rounded-lg font-black transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--landing-success)]";
  const sizes = size === "sm" ? "min-h-10 px-4 text-sm" : "min-h-12 px-5 text-sm";
  const variants = {
    primary:
      "bg-[var(--landing-text)] text-[var(--landing-bg)] shadow-[0_18px_48px_var(--landing-shadow)] hover:bg-[var(--landing-success)] hover:text-[#050505]",
    secondary:
      "border border-[var(--landing-border)] bg-[var(--landing-surface)] text-[var(--landing-text)] hover:bg-[var(--landing-card)]",
    ghost:
      "bg-[var(--landing-card)] text-[var(--landing-text)] hover:bg-[var(--landing-elevated)]",
  };

  const className = `${base} ${sizes} ${variants[variant]}`;
  const content = (
    <>
      <span>{children}</span>
      {Icon ? <Icon className="size-4" /> : null}
    </>
  );

  return (
    <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }} className="inline-flex">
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
    </motion.span>
  );
}
