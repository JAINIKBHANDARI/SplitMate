import { useLayoutEffect, useRef, useMemo, useState } from "react";
import { Link, NavLink, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Download,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "../lib/api";
import { groupPath, nameOf, people, useData, useSave } from "../lib/data";
import { dateLabel, money } from "../lib/format";
import { useAuth } from "../providers/auth";
import {
  Avatar,
  Balance,
  Button,
  Confirm,
  Dialog,
  Empty,
  GroupIcon,
  Money,
  Notice,
  Result,
} from "../components/ui";
import { ExpenseDialog, ExpenseMark } from "../features/expenses/ExpenseDialog";
import SettlementDialog from "../features/groups/SettlementDialog";
import { Members, Settings, Plans } from "../features/groups/Management";
import NotFound from "./NotFound";

const tabs = [
  "Overview",
  "Expenses",
  "Balances",
  "Members",
  "Recurring",
  "Budgets",
  "Activity",
  "Settings",
];

export default function GroupDetail() {
  const { groupId, "*": tab } = useParams();
  const group = useData("/groups/" + groupId);
  if (!tabs.some((t) => t.toLowerCase() === (tab || "overview"))) return <NotFound />;
  return (
    <Result query={group}>
      {group.data && <Detail key={groupId} group={group.data.group} tab={tab || "overview"} />}
    </Result>
  );
}
function Detail({ group, tab }) {
  const { user } = useAuth();
  const strip = useRef(null);
  useLayoutEffect(() => {
    const bar = strip.current;
    const reveal = () => {
      const item = bar.querySelector(".current");
      if (item) bar.scrollLeft = item.offsetLeft - (bar.clientWidth - item.offsetWidth) / 2;
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(bar);
    reveal();
    return () => observer.disconnect();
  }, [tab]);
  const [modal, set] = useState(null);
  const [params, change] = useSearchParams();
  const path = "/groups/" + group._id;
  const link = groupPath(group);
  const expenses = useData(
    path + "/expenses" + (tab === "overview" ? "?limit=5" : ""),
    ["overview", "expenses", "budgets"].includes(tab),
  );
  const balance = useData(path + "/balances", ["overview", "balances"].includes(tab));
  const activity = useData(path + "/activity", tab === "activity");
  const rows = expenses.data?.expenses || [];
  const summary = balance.data;
  const mine = summary?.balances.find((b) => b.user === user._id)?.amountMinor ?? 0;
  const close = () => set(null);
  const remove = useSave((id) => api.delete(path + "/expenses/" + id), close);
  const view = rows.find((r) => r._id === params.get("view"));
  const select = (expense) => change({ view: expense._id });
  function edit(kind, expense) {
    change({}, { replace: true });
    set({ kind, expense });
  }
  const name = (id) =>
    nameOf(
      people(group).find((p) => p._id === id),
      user,
    );
  const canEdit = (e) => [group.createdBy?._id, e.paidBy?._id].includes(user._id);
  const add = () => set({ kind: "expense" });
  const settle = (suggestion) => set({ kind: "settle", suggestion });
  const suggestions = (
    <section>
      <div className="section-heading">
        <h2>Settle up</h2>
        {group.members.length > 1 && (
          <Button variant="secondary small" onClick={() => settle()}>
            Record payment
          </Button>
        )}
      </div>
      <Result query={balance}>
        {summary?.suggestions.length ? (
          <div className="list">
            {summary.suggestions.map((s) => (
              <div className="row suggestion" key={s.from + s.to}>
                <span className="grow">
                  <strong>
                    {name(s.from)} <ArrowRight /> {name(s.to)}
                  </strong>
                  <small>
                    {s.from === user._id
                      ? "You owe"
                      : s.to === user._id
                        ? "You’re owed"
                        : "Suggested payment"}
                  </small>
                </span>
                <Money amount={s.amountMinor} currency={group.currency} />
                <Button variant="secondary small" onClick={() => settle(s)}>
                  Settle
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon={CircleCheck} title="All settled up">
            <p>No outstanding balances.</p>
          </Empty>
        )}
      </Result>
    </section>
  );
  const expenseProps = { group, rows, select, add };
  return (
    <>
      <Link className="back" to="/app/groups">
        <ArrowLeft />
        Groups
      </Link>
      <header className="page-head group-head">
        <div className="status">
          <GroupIcon group={group} />
          <div>
            <h1>{group.name}</h1>
            <p>
              {group.members.length} {group.members.length === 1 ? "member" : "members"} ·{" "}
              {group.currency}
              {group.archived ? " · Archived" : ""}
            </p>
          </div>
        </div>
        <Button onClick={add}>
          <Plus />
          Add expense
        </Button>
      </header>
      <nav ref={strip} className="tabs" aria-label="Group sections">
        {tabs.map((t) => (
          <NavLink
            key={t}
            aria-current={t.toLowerCase() === tab ? "page" : undefined}
            end
            to={link + "/" + t.toLowerCase()}
            className={tab === t.toLowerCase() ? "current" : ""}
          >
            {t}
          </NavLink>
        ))}
      </nav>
      {tab === "overview" && (
        <>
          {group.description && <p>{group.description}</p>}
          <Result query={balance}>
            {summary && (
              <div className="stats group-stats">
                <div>
                  <small>Total spent</small>
                  <Money amount={summary.totalSpentMinor} currency={group.currency} animate />
                </div>
                <div>
                  <small>{mine < 0 ? "You owe" : mine > 0 ? "You’re owed" : "Your balance"}</small>
                  <span className={mine < 0 ? "negative" : mine > 0 ? "positive" : ""}>
                    <Money amount={Math.abs(mine)} currency={group.currency} animate />
                  </span>
                </div>
                <div>
                  <small>Suggested payments</small>
                  <strong>{summary.suggestions.length}</strong>
                </div>
              </div>
            )}
          </Result>
          <div className="overview-columns group-columns">
            <section>
              <div className="section-heading">
                <h2>Recent expenses</h2>
                <Link className="text-link" to={link + "/expenses"}>
                  View all <ArrowRight />
                </Link>
              </div>
              <Result query={expenses}>
                <Expenses {...expenseProps} compact />
              </Result>
            </section>
            {suggestions}
          </div>
        </>
      )}
      {tab === "expenses" && (
        <Result query={expenses}>
          <Expenses {...expenseProps} />
        </Result>
      )}
      {tab === "balances" && (
        <div className="overview-columns group-columns">
          <section>
            <div className="section-heading">
              <h2>Member balances</h2>
            </div>
            <Result query={balance}>
              <div className="list">
                {summary?.balances.map((b) => (
                  <div className="row" key={b.user}>
                    <Avatar user={{ name: name(b.user) }} />
                    <strong className="grow">{name(b.user)}</strong>
                    {b.user === user._id ? (
                      <Balance amount={b.amountMinor} currency={group.currency} />
                    ) : (
                      <span
                        className={
                          "balance " +
                          (b.amountMinor > 0 ? "positive" : b.amountMinor < 0 ? "negative" : "")
                        }
                      >
                        {b.amountMinor === 0 ? (
                          <>
                            <Check />
                            Settled up
                          </>
                        ) : (
                          <>
                            <small>{b.amountMinor > 0 ? "Gets back" : "Owes"}</small>
                            <Money amount={Math.abs(b.amountMinor)} currency={group.currency} />
                          </>
                        )}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </Result>
          </section>
          {suggestions}
        </div>
      )}
      {tab === "members" && <Members group={group} />}
      {tab === "settings" && <Settings group={group} />}
      {tab === "recurring" && <Plans group={group} key={tab} recurring />}
      {tab === "budgets" && (
        <Result query={expenses}>
          <Plans group={group} key={tab} expenses={rows} />
        </Result>
      )}
      {tab === "activity" && (
        <Result query={activity}>
          <h2>Recent activity</h2>
          <div className="list">
            {activity.data?.activity.length ? (
              activity.data.activity.map((item) => (
                <div className="row" key={item._id}>
                  <Avatar user={item.actorId} />
                  <span className="grow">
                    <b>{item.actorId?.name}</b> {item.label || item.message}
                    <small>{dateLabel(item.createdAt)}</small>
                  </span>
                  {item.amountMinor != null && (
                    <Money amount={item.amountMinor} currency={group.currency} />
                  )}
                </div>
              ))
            ) : (
              <Empty title="No group activity yet" />
            )}
          </div>
        </Result>
      )}
      {modal?.kind === "expense" && (
        <ExpenseDialog close={close} group={group} expense={modal.expense} />
      )}
      {modal?.kind === "settle" && (
        <SettlementDialog close={close} group={group} suggestion={modal.suggestion} />
      )}
      {modal?.kind === "delete" && (
        <Confirm
          title="Delete expense?"
          label="Delete expense"
          cancel={close}
          save={remove}
          onSubmit={() => remove.mutate(modal.expense._id)}
        >
          This removes “{modal.expense.title}” for {money(modal.expense.amountMinor, group.currency)}{" "}
          and recalculates everyone’s balance. This cannot be undone.
        </Confirm>
      )}
      {view && (
        <ExpenseDetails
          {...{ group, view, name, edit }}
          allowed={canEdit(view)}
          close={() => change({}, { replace: true })}
        />
      )}
    </>
  );
}
function Expenses({ group, rows, select, compact, add }) {
  const [search, set] = useState("");
  const [category, filter] = useState("");
  const [sort, order] = useState("recent");
  const [limit, more] = useState(40);
  const filtered = useMemo(() => {
    if (compact) return rows.slice(0, 5);
    const needle = search.trim().toLowerCase();
    const result = rows.filter(
      (e) =>
        (!category || category === e.category) &&
        [e.title, e.category, e.note, e.paidBy?.name].join(" ").toLowerCase().includes(needle),
    );
    if (sort === "oldest") result.reverse();
    if (sort === "highest") result.sort((a, b) => b.amountMinor - a.amountMinor);
    return result;
  }, [rows, search, category, sort, compact]);
  if (!rows.length)
    return (
      <Empty title="No expenses yet">
        <Button variant="secondary" onClick={add}>
          Add your first expense
        </Button>
      </Empty>
    );
  return (
    <>
      {!compact && (
        <div className="filters">
          <input
            type="search"
            className="field"
            placeholder="Search expenses or people"
            aria-label="Search expenses"
            value={search}
            onChange={(e) => set(e.target.value)}
          />
          <select
            className="field"
            value={category}
            aria-label="Filter category"
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All categories</option>
            {[...new Set(rows.map((e) => e.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            className="field"
            aria-label="Sort expenses"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Largest first</option>
          </select>
        </div>
      )}
      {filtered.length ? (
        <div className="list">
          {filtered.slice(0, limit).map((e) => (
            <button key={e._id} className="row" onClick={() => select(e)}>
              <ExpenseMark category={e.category} />
              <span className="grow">
                <strong>{e.title}</strong>
                <small>
                  {e.paidBy?.name} paid · {dateLabel(e.expenseDate)}
                </small>
              </span>
              {!compact && <span className="category-label">{e.category}</span>}
              <Money amount={e.amountMinor} currency={group.currency} />
            </button>
          ))}
        </div>
      ) : (
        <Empty title="No matching expenses">
          <Button
            variant="secondary"
            onClick={() => {
              set("");
              filter("");
            }}
          >
            Clear filters
          </Button>
        </Empty>
      )}
      {limit < filtered.length && (
        <Button variant="secondary" onClick={() => more(limit + 40)}>
          Show more expenses
        </Button>
      )}
    </>
  );
}
function ExpenseDetails({ view, group, allowed, edit, close, name }) {
  const [error, set] = useState("");
  async function download() {
    try {
      const blob = await api.get("/groups/" + group._id + "/expenses/" + view._id + "/receipt", {
        responseType: "blob",
      });
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(blob);
      anchor.download = "receipt." + view.receiptType.split("/")[1];
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
    } catch {
      set("Could not download the receipt. Please try again.");
    }
  }
  return (
    <Dialog title="Expense details" onClose={close}>
      <div className="stack">
        <div className="row">
          <ExpenseMark category={view.category} />
          <span className="grow">
            <strong>{view.title}</strong>
            <small>
              {view.category} · {dateLabel(view.date)}
            </small>
          </span>
          <Money amount={view.amountMinor} currency={group.currency} />
        </div>
        <div>
          <p>
            Paid by {view.paidBy?.name} · {view.splitType} split
          </p>
          {view.note && <p>{view.note}</p>}
        </div>
        <div className="stack">
          {view.splits.map((s) => (
            <div className="pair" key={s._id}>
              <span>
                {name(s.user?._id)}
                {s.input != null
                  ? " · " + s.input + (view.splitType === "percentage" ? "%" : " shares")
                  : ""}
              </span>
              <Money amount={Math.round(s.amountOwed * 100)} currency={group.currency} />
            </div>
          ))}
        </div>
        {view.receiptType && (
          <Button variant="secondary" onClick={download}>
            <Download />
            Download receipt
          </Button>
        )}
        <Notice error={error} />
        {allowed && (
          <div className="pair">
            <Button variant="ghost" onClick={() => edit("delete", view)}>
              <Trash2 />
              Delete
            </Button>
            <Button onClick={() => edit("expense", view)}>
              <Pencil />
              Edit expense
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
