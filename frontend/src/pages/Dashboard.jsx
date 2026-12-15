import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Plus,
  UsersRound,
} from "lucide-react";
import { Button, Disclosure, Empty, Money, Result } from "../components/ui";
import { ExpenseDialog, ExpenseMark } from "../features/expenses/ExpenseDialog";
import { GroupRow, NewGroup } from "./Groups";
import { groupPath, useData, useGroups } from "../lib/data";
import { dateLabel } from "../lib/format";
import { useAuth } from "../providers/auth";

function Landscape() {
  return (
    <svg className="landscape" aria-hidden="true" viewBox="0 0 240 132" fill="none">
      <circle cx="164" cy="46" r="24" fill="var(--sun)" />
      <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M91 41q5 -1 9 4q1 -6 7 -7m6 -7q4 0 6 3q1 -5 5 -5" />
        <path fill="var(--hill)" d="M2 132Q54 67 110 77Q149 82 193 59Q220 46 246 43V135Z" />
        <path fill="var(--hill2)" d="M27 138 Q97 68 164 88 Q207 101 255 68V139Z" />
        <path fill="var(--hill3)" d="M68 136 Q107 105 160 107 Q203 107 251 88V141Z" />
        <path d="M124 130Q150 112 176 112Q210 112 222 105M145 130Q171 118 185 118M87 108Q109 94 132 94M64 88q20 -8 38 -7" />
        <g fill="var(--trees)">
          {[
            [187, 88, 25],
            [199, 90, 42],
            [213, 90, 29],
            [78, 116, 21],
            [68, 124, 29],
          ].map(([x, y, h]) => (
            <path key={x} d={`M${x} ${y}v-8h-4l4 -${h - 8}l4 ${h - 8}h-4`} />
          ))}
        </g>
      </g>
    </svg>
  );
}
export default function Dashboard() {
  const groups = useGroups();
  const list = groups.data?.groups || [];
  const available = [...new Set(list.map((g) => g.currency))];
  const { user } = useAuth();
  const [selection, select] = useState("");
  const currency = available.includes(selection)
    ? selection
    : available.includes(user.defaultCurrency)
      ? user.defaultCurrency
      : available[0] || user.defaultCurrency;
  const query = useData("/dashboard?currency=" + encodeURIComponent(currency), !!groups.data);
  const [modal, show] = useState("");
  const close = () => show("");
  const current = list.filter((g) => g.currency === currency);
  const active = current.filter((g) => !g.archived);
  const add = () => show(active.length ? "expense" : "group");
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Overview</h1>
          <p>
            {new Intl.DateTimeFormat("en-IN", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            }).format(new Date())}
          </p>
        </div>
        <div className="inline-actions">
          {available.length > 1 && (
            <select
              className="field currency"
              aria-label="Show balances in"
              value={currency}
              onChange={(e) => select(e.target.value)}
            >
              {available.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
          <Button onClick={add} disabled={!groups.data}>
            <Plus />
            {groups.data && !active.length ? "New group" : "Add expense"}
          </Button>
        </div>
      </header>
      <Result query={groups}>
        <Result query={query}>
          {query.data && <Overview data={query.data} currency={currency} active={active} />}
        </Result>
      </Result>
      {modal === "group" && <NewGroup close={close} />}
      {modal === "expense" && <ExpenseDialog groups={active} close={close} />}
    </>
  );
}
function Overview({ data, currency, active }) {
  const { summary, recentExpenses, pendingSettlements } = data;
  const net = summary.youAreOwedMinor - summary.youOweMinor;
  const groups = data.groups.filter((g) => !g.archived);
  const due = data.recurringDue;
  return (
    <>
      <section className="summary" aria-label="Financial summary">
        <div className="net">
          <Landscape />
          <div>
            <h2>Net balance</h2>
            <Money amount={net} currency={currency} animate />
            <div className="net-desc">
              {net > 0
                ? "In your favour"
                : net < 0
                  ? "Outstanding"
                  : summary.youOweMinor
                    ? "Even balance"
                    : "All settled up"}
            </div>
          </div>
        </div>
        <div className="totals">
          <Link to="/app/settlements">
            <span className="status">
              <span className="mini-tile positive">
                <ArrowDownLeft />
              </span>
              You’re owed
            </span>
            <Money amount={summary.youAreOwedMinor} currency={currency} animate />
          </Link>
          <Link to="/app/settlements">
            <span className="status">
              <span className="mini-tile negative">
                <ArrowUpRight />
              </span>
              You owe
            </span>
            <Money amount={summary.youOweMinor} currency={currency} animate />
          </Link>
        </div>
      </section>
      {(pendingSettlements.length > 0 || due.length > 0) && (
        <div className="attention">
          {!!pendingSettlements.length && (
            <Link to="/app/settlements" className="text-link">
              {pendingSettlements.length} pending{" "}
              {pendingSettlements.length === 1 ? "settlement" : "settlements"} <ArrowRight />
            </Link>
          )}
          {due.map((r) => (
            <Link className="text-link" key={r._id} to={"/app/groups/" + r.group + "/recurring"}>
              <CalendarClock />
              {r.title} due {dateLabel(r.nextOccurrenceDate)} <ArrowRight />
            </Link>
          ))}
        </div>
      )}
      <div className="overview-columns">
        <section>
          <div className="section-heading">
            <h2>Recent expenses</h2>
          </div>
          {recentExpenses.length ? (
            <div className="list">
              {recentExpenses.map((e) => (
                <Link
                  key={e._id}
                  className="row"
                  to={groupPath(e.groupId) + "/expenses?view=" + e._id}
                >
                  <ExpenseMark category={e.category} />
                  <span className="grow">
                    <strong>{e.title}</strong>
                    <small>
                      {e.groupId.name} · {dateLabel(e.createdAt)}
                    </small>
                  </span>
                  <Money amount={e.amountMinor} currency={e.currency} />
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="No expenses yet">
              <p>
                {active.length
                  ? "Record a shared purchase to see it here."
                  : "Create your first group to start splitting costs."}
              </p>
            </Empty>
          )}
        </section>
        <section>
          <div className="section-heading">
            <h2>Groups</h2>
            <Link className="text-link" to="/app/groups">
              View all <ArrowRight />
            </Link>
          </div>
          {groups.length ? (
            <div className="list">
              {groups.slice(0, 5).map((g) => (
                <GroupRow key={g._id} group={g} preview />
              ))}
            </div>
          ) : (
            <Empty icon={UsersRound} title="No active groups">
              <Link className="text-link" to="/app/groups?new=1">
                Create a group <ArrowRight />
              </Link>
            </Empty>
          )}
        </section>
      </div>
      <section className="insights">
        <Disclosure
          summary={
            <>
              <h2 className="grow">Spending breakdown</h2>
              <span className="muted">You paid</span>
              <Money amount={summary.yourPaidMinor} currency={currency} />
            </>
          }
        >
          <div className="stats">
            {[
              ["Total group spend", summary.totalSpentMinor],
              ["Your share", summary.yourShareMinor],
              ["You paid", summary.yourPaidMinor],
            ].map(([label, n]) => (
              <div key={label}>
                <small>{label}</small>
                <Money amount={n} currency={currency} />
              </div>
            ))}
          </div>
          <div className="overview-columns">
            {[
              ["You paid by month", data.monthlySpending],
              ["You paid by category", data.categorySpending],
            ].map(([title, rows]) => (
              <div key={title}>
                <h3>{title}</h3>
                {rows.map((row) => (
                  <div className="meter-row" key={row.key || row.category}>
                    <span>{row.label || row.category}</span>
                    <meter
                      max={Math.max(1, ...rows.map((r) => r.amountMinor))}
                      value={row.amountMinor}
                    />
                    <Money amount={row.amountMinor} currency={currency} />
                  </div>
                ))}
                {!rows.length && <p>No payments yet.</p>}
              </div>
            ))}
          </div>
          {[...data.topGroups]
            .sort((a, b) => b.amountMinor - a.amountMinor)
            .map((g) => (
              <Link className="row" key={g._id} to={groupPath(g)}>
                <span className="grow">{g.name} · total spend</span>
                <Money amount={g.amountMinor} currency={currency} />
                <ChevronRight />
              </Link>
            ))}
          {data.budgetStatus.map((b) => (
            <Link className="row" key={b._id} to={"/app/groups/" + b.group + "/budgets"}>
              <span className="grow">
                {data.groups.find((g) => g._id === b.group)?.name} · {b.month} budget
              </span>
              <Money amount={b.amountMinor} currency={currency} />
              <ChevronRight />
            </Link>
          ))}
        </Disclosure>
      </section>
    </>
  );
}
