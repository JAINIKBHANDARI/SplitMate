import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowLeftRight, Plus } from "lucide-react";
import { Button, Choice, Dialog, Disclosure, Empty, Money, Notice, Result } from "../components/ui";
import SettlementDialog from "../features/groups/SettlementDialog";
import { api } from "../lib/api";
import { groupPath, nameOf, useData, useGroups, useSave } from "../lib/data";
import { dateLabel } from "../lib/format";
import { useAuth } from "../providers/auth";

export default function Settlements() {
  const query = useData("/dashboard/settlements");
  const groups = useGroups();
  const [group, choose] = useState(null);
  const [filter, set] = useState("all");
  const [limit, more] = useState(40);
  const { user } = useAuth();
  const close = () => choose(null);
  const update = useSave(({ item, status }) =>
    api.patch("/groups/" + item.group._id + "/settlements/" + item._id, { status }),
  );
  const pending = (s) => ["sent", "pending"].includes(s.status);
  const rows = (query.data?.settlements || []).filter(
    (s) => filter === "all" || (filter === "pending" ? pending(s) : s.status === "completed"),
  );
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Settlements</h1>
          <p>Recorded payments and requests awaiting confirmation.</p>
        </div>
        <Button onClick={() => choose("select")}>
          <Plus />
          Record settlement
        </Button>
      </header>
      <div className="history-select">
        <Choice
          label="Settlement status"
          value={filter}
          options={{ all: "All", pending: "Pending", completed: "Completed" }}
          onChange={set}
        />
      </div>
      <Notice error={update.error} />
      <Result query={query}>
        {!rows.length ? (
          <Empty
            icon={ArrowLeftRight}
            title={filter === "pending" ? "No pending settlements" : "No settlements yet"}
          >
            <Link className="text-link" to="/app/groups">
              View group balances <ArrowRight />
            </Link>
          </Empty>
        ) : (
          <div className="list">
            {rows.slice(0, limit).map((s) => (
              <Disclosure
                key={s._id}
                summary={
                  <>
                    <span
                      className={
                        "tile " + (pending(s) ? "tone-1" : s.status === "completed" ? "tone-0" : "")
                      }
                    >
                      <ArrowLeftRight />
                    </span>
                    <span className="grow">
                      <strong>
                        {nameOf(s.from, user)} to {nameOf(s.to, user)}
                      </strong>
                      <small>
                        {s.group.name} · {dateLabel(s.settledAt)}
                      </small>
                    </span>
                    <span className="balance">
                      <Money amount={Math.round(s.amount * 100)} currency={s.group.currency} />
                      <small>
                        {pending(s)
                          ? "Pending"
                          : s.status === "completed"
                            ? "Completed"
                            : "Cancelled"}
                      </small>
                    </span>
                  </>
                }
              >
                <div className="history-detail stack">
                  <p>
                    {s.method?.toUpperCase() || "Payment record"}
                    {s.transactionRef ? " · " + s.transactionRef : ""}
                    {s.note ? " · " + s.note : ""}
                  </p>
                  <div className="inline-actions">
                    <Link className="text-link" to={groupPath(s.group) + "/balances"}>
                      Group balances <ArrowRight />
                    </Link>
                    {pending(s) && s.to._id === user._id && (
                      <Button
                        busy={update.isPending}
                        onClick={() => update.mutate({ item: s, status: "completed" })}
                      >
                        Confirm receipt
                      </Button>
                    )}
                    {pending(s) && s.from._id === user._id && (
                      <Button
                        variant="secondary"
                        busy={update.isPending}
                        onClick={() => update.mutate({ item: s, status: "rejected" })}
                      >
                        Cancel record
                      </Button>
                    )}
                  </div>
                </div>
              </Disclosure>
            ))}
          </div>
        )}
        {rows.length > limit && (
          <Button variant="secondary" onClick={() => more(limit + 40)}>
            Show more payments
          </Button>
        )}
      </Result>
      {group === "select" ? (
        <Dialog title="Choose a group" onClose={close}>
          <Result query={groups}>
            {groups.data?.groups.length ? (
              groups.data.groups.map((g) => (
                <button
                  className="row"
                  key={g._id}
                  disabled={g.members.length < 2}
                  onClick={() => choose(g)}
                >
                  <span className="grow">
                    {g.name}
                    <small>{g.members.length < 2 ? "Add a member first" : g.currency}</small>
                  </span>
                  <ArrowRight />
                </button>
              ))
            ) : (
              <p>Create a group and add a member to get started.</p>
            )}
            <Link to="/app/groups" className="text-link">
              Manage groups <ArrowRight />
            </Link>
          </Result>
        </Dialog>
      ) : (
        group && <SettlementDialog group={group} close={close} />
      )}
    </>
  );
}
