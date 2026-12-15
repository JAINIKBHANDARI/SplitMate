import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, ChevronRight, Plus, UsersRound } from "lucide-react";
import {
  Actions,
  Avatar,
  Balance,
  Button,
  Choice,
  Dialog,
  Empty,
  Field,
  GroupIcon,
  Result,
  Select,
} from "../components/ui";
import { useAuth } from "../providers/auth";
import { api } from "../lib/api";
import { currencies, formData, groupPath, people, useGroups, useSave } from "../lib/data";

export function GroupRow({ group, preview = false }) {
  const members = people(group);
  return (
    <Link className="row group-row" to={groupPath(group)}>
      <GroupIcon group={group} />
      <span className="grow">
        <strong>{group.name}</strong>
        <small>
          {members.length} {members.length === 1 ? "member" : "members"}
          {!preview && " · " + group.currency}
          {group.archived ? " · Archived" : ""}
        </small>
      </span>
      {!preview && (
        <>
          <span className="group-description">{group.description}</span>
          <span className="avatar-pile">
            {members.slice(0, 4).map((user) => (
              <Avatar user={user} key={user._id} />
            ))}
            {members.length > 4 && <span className="avatar">+{members.length - 4}</span>}
          </span>
        </>
      )}
      {group.balanceMinor != null ? (
        <Balance amount={group.balanceMinor} currency={group.currency} />
      ) : (
        <ChevronRight />
      )}
    </Link>
  );
}

export function NewGroup({ close }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const save = useSave(
    (data) => api.post("/groups", data),
    ({ group }) => {
      close();
      navigate(groupPath(group));
    },
  );
  return (
    <Dialog title="New group" onClose={close} busy={save.isPending}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!save.isPending) save.mutate(formData(e.currentTarget));
        }}
      >
        <Field
          data-focus
          label="Group name"
          name="name"
          placeholder="Weekend in Goa"
          required
          pattern=".*\S.*"
        />
        <Field
          label="Description (optional)"
          name="description"
          placeholder="What are we splitting?"
        />
        <Select label="Currency" name="currency" defaultValue={user.defaultCurrency}>
          {currencies.map((c, i) => (
            <option key={c} value={c}>
              {c} · {["Indian rupee", "US dollar", "Euro", "British pound"][i]}
            </option>
          ))}
        </Select>
        <Actions cancel={close} save={save} label="Create group" />
      </form>
    </Dialog>
  );
}
export default function Groups() {
  const [params, change] = useSearchParams();
  const [view, setView] = useState("active");
  const query = useGroups();
  const groups = query.data?.groups || [];
  const rows = groups.filter((g) => !!g.archived === (view === "archived"));
  const open = () => change({ new: "1" });
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Groups</h1>
          <p>Shared expenses, members and balances.</p>
        </div>
        <Button onClick={open}>
          <Plus />
          New group
        </Button>
      </header>
      <Result query={query}>
        {groups.some((g) => g.archived) && (
          <div className="view-select">
            <Choice
              label="Group status"
              options={{ active: "Active", archived: "Archived" }}
              value={view}
              onChange={setView}
            />
          </div>
        )}
        {rows.length ? (
          <div className="list">
            {rows.map((g) => (
              <GroupRow group={g} key={g._id} />
            ))}
          </div>
        ) : (
          <Empty title="No active groups" icon={UsersRound}>
            <p>Start with a household, trip or group of friends.</p>
            <Button variant="secondary" onClick={open}>
              Create a group <ArrowUpRight />
            </Button>
          </Empty>
        )}
      </Result>
      {params.has("new") && <NewGroup close={() => change({}, { replace: true })} />}
    </>
  );
}
