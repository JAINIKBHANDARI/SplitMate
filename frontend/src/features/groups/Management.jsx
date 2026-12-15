import { useState } from "react";
import { Archive, CalendarClock, Check, Copy, Plus, Trash2, UserPlus, Wallet } from "lucide-react";
import {
  Actions,
  Avatar,
  Button,
  Choice,
  Confirm,
  Dialog,
  Empty,
  Field,
  IconButton,
  Money,
  Notice,
  Select,
} from "../../components/ui";
import { api } from "../../lib/api";
import { categories, formData, minor, people, today, useSave } from "../../lib/data";
import { dateLabel } from "../../lib/format";
import { useAuth } from "../../providers/auth";
import { ExpenseDialog } from "../expenses/ExpenseDialog";

export function Members({ group }) {
  const { user } = useAuth();
  const [dialog, show] = useState("");
  const [mode, set] = useState("invite");
  const [copied, feedback] = useState("");
  const url = location.origin + "/app/groups/join/" + group.inviteCode;
  const path = "/groups/" + group._id + "/members";
  const close = () => show("");
  const save = useSave(
    (fields) => api.post(path + (mode === "guest" ? "/guest" : ""), fields),
    close,
  );
  const remove = useSave(() => api.delete(path + "/" + dialog._id), close);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      feedback("Copied");
    } catch {
      feedback("Select and copy the link below.");
    }
  }
  return (
    <>
      <div className="section-heading">
        <h2>Members</h2>
        <Button
          variant="secondary"
          onClick={() => {
            save.reset();
            show("add");
          }}
        >
          <UserPlus />
          Add member
        </Button>
      </div>
      <div className="list">
        {people(group).map((p) => (
          <div className="row" key={p._id}>
            <Avatar user={p} />
            <span className="grow">
              <strong>
                {p.name}
                {p._id === user._id ? " (you)" : ""}
              </strong>
              <small>{p.email.endsWith("@splitmate.local") ? "Guest" : p.email}</small>
            </span>
            {p._id === group.createdBy._id ? (
              <small>Creator</small>
            ) : (
              user._id === group.createdBy._id && (
                <IconButton
                  label={"Remove " + p.name}
                  onClick={() => {
                    remove.reset();
                    show(p);
                  }}
                >
                  <Trash2 />
                </IconButton>
              )
            )}
          </div>
        ))}
      </div>
      <section className="settings-part">
        <div>
          <h2>Invite link</h2>
          <p>Anyone with this link can join. Share it only with people you know.</p>
        </div>
        <div className="stack">
          <textarea
            rows="3"
            className="field invite-url"
            readOnly
            value={url}
            aria-label="Invite link"
            onFocus={(e) => e.target.select()}
          />
          <Button variant="secondary" onClick={copy}>
            {copied === "Copied" ? <Check /> : <Copy />}Copy link
          </Button>
          <span role="status">{copied}</span>
        </div>
      </section>
      {dialog === "add" && (
        <Dialog title="Add member" onClose={close} busy={save.isPending}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!save.isPending) save.mutate(formData(e.currentTarget));
            }}
          >
            <Choice
              label="Member type"
              value={mode}
              options={{ invite: "By email", guest: "Guest" }}
              onChange={(m) => {
                save.reset();
                set(m);
              }}
            />
            {mode === "invite" ? (
              <>
                <Field
                  key="email"
                  label="Email"
                  type="email"
                  name="email"
                  placeholder="friend@example.com"
                  required
                />
                <p>
                  They’ll be added immediately. New members can set a password through email recovery.
                </p>
              </>
            ) : (
              <>
                <Field key="name" label="Guest name" name="name" required />
                <Field label="Phone (optional)" type="tel" name="phone" />
              </>
            )}
            <Actions
              cancel={close}
              label={mode === "guest" ? "Add guest" : "Add to group"}
              save={save}
            />
          </form>
        </Dialog>
      )}
      {dialog?._id && (
        <Confirm
          title="Remove member?"
          label="Remove"
          onSubmit={() => remove.mutate()}
          cancel={close}
          save={remove}
        >
          Remove {dialog.name} from {group.name}? Members with financial history must stay in the
          group.
        </Confirm>
      )}
    </>
  );
}
export function Settings({ group }) {
  const path = "/groups/" + group._id;
  const { user } = useAuth();
  const save = useSave((fields) => api.patch(path, fields));
  const archive = useSave(() => api.post(path + "/archive", { archived: !group.archived }));
  return (
    <>
      <section className="settings-part">
        <div>
          <h2>Group details</h2>
          <p>
            {group.currency} · Created by {group.createdBy.name}
          </p>
        </div>
        <form
          className="stack"
          onChange={() => {
            if (!save.isPending) save.reset();
          }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!save.isPending) save.mutate(formData(e.currentTarget));
          }}
        >
          <Field name="name" label="Group name" required pattern=".*\S.*" defaultValue={group.name} />
          <Field name="description" label="Description" defaultValue={group.description} />
          <Notice error={save.error}>{save.isSuccess ? "Group saved." : null}</Notice>
          <Button busy={save.isPending}>Save changes</Button>
        </form>
      </section>
      {user._id === group.createdBy._id && (
        <section className="settings-part">
          <div>
            <h2>{group.archived ? "Restore group" : "Archive group"}</h2>
            <p>Archived groups keep their history and balances.</p>
          </div>
          <div>
            <Button variant="secondary" busy={archive.isPending} onClick={() => archive.mutate()}>
              <Archive />
              {group.archived ? "Restore group" : "Archive group"}
            </Button>
            <Notice error={archive.error} />
          </div>
        </section>
      )}
    </>
  );
}
export function Plans({ group, recurring = false, expenses }) {
  const { user } = useAuth();
  const rows = recurring ? group.recurring : group.budgets;
  const path = "/groups/" + group._id + (recurring ? "/recurring" : "/budgets");
  const [modal, show] = useState("");
  const [target, choose] = useState(null);
  const close = () => show("");
  const save = useSave((data) => api.post(path, data), close);
  const remove = useSave(() => api.delete(path + "/" + target._id), close);
  const toggle = useSave((rule) =>
    api.patch(path + "/" + rule._id, { status: rule.status === "active" ? "paused" : "active" }),
  );
  const title = recurring ? "Recurring bills" : "Monthly budgets";
  const button = recurring ? "Create rule" : "Set budget";
  function submit(e) {
    e.preventDefault();
    if (save.isPending) return;
    const data = formData(e.currentTarget);
    data.amountMinor = minor(data.amount);
    if (recurring) {
      data.interval = Number(data.interval);
      data.reminderDaysBefore = Number(data.reminderDaysBefore);
    }
    save.mutate(data);
  }
  return (
    <>
      <div className="section-heading">
        <h2>{title}</h2>
        <Button
          variant="secondary"
          onClick={() => {
            save.reset();
            show("add");
          }}
        >
          <Plus />
          {button}
        </Button>
      </div>
      {recurring && (
        <p>
          Review and add each bill before it counts toward balances. Due bills appear on Overview.
        </p>
      )}
      {!rows?.length ? (
        <Empty
          icon={recurring ? CalendarClock : Wallet}
          title={recurring ? "No recurring bills" : "No budgets yet"}
        />
      ) : (
        <div className="list">
          {rows.map((row) => {
            const spent = recurring
              ? 0
              : expenses
                  .filter(
                    (e) =>
                      e.date.startsWith(row.month) && (!row.category || row.category === e.category),
                  )
                  .reduce((sum, e) => sum + e.amountMinor, 0);
            const paused = row.status === "paused";
            const ratio = Math.round((100 * spent) / row.amountMinor);
            return (
              <div key={row._id} className="row plan">
                <div className="grow">
                  <strong>{recurring ? row.title : row.category || "All categories"}</strong>
                  <small>
                    {recurring
                      ? (paused ? "Paused" : "Next " + dateLabel(row.nextOccurrenceDate)) +
                        " · Every " +
                        row.interval +
                        " " +
                        { weekly: "week", monthly: "month", custom: "day" }[row.frequency] +
                        (row.interval > 1 ? "s" : "")
                      : row.month + " · " + ratio + "% used"}
                  </small>
                  {!recurring && (
                    <meter
                      max={row.amountMinor}
                      value={Math.min(spent, row.amountMinor)}
                      aria-label="Budget used"
                    />
                  )}
                </div>
                <div className="plan-amount">
                  {!recurring && (
                    <>
                      <Money amount={spent} currency={group.currency} /> /{" "}
                    </>
                  )}
                  <Money amount={row.amountMinor} currency={group.currency} />
                </div>
                <div className="inline-actions">
                  {recurring && (
                    <>
                      <Button
                        variant="ghost small"
                        disabled={toggle.isPending}
                        onClick={() => toggle.mutate(row)}
                      >
                        {paused ? "Resume" : "Pause"}
                      </Button>
                      {!paused && (
                        <Button
                          variant="secondary small"
                          onClick={() => {
                            choose(row);
                            show("post");
                          }}
                        >
                          Add bill
                        </Button>
                      )}
                    </>
                  )}
                  <IconButton
                    label={recurring ? "Delete rule" : "Delete budget"}
                    onClick={() => {
                      choose(row);
                      remove.reset();
                      show("delete");
                    }}
                  >
                    <Trash2 />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Notice error={toggle.error} />
      {modal === "post" && <ExpenseDialog group={group} rule={target} close={close} />}
      {modal === "delete" && (
        <Confirm
          title={recurring ? "Delete recurring rule?" : "Delete budget?"}
          save={remove}
          cancel={close}
          label="Delete"
          onSubmit={() => remove.mutate()}
        >
          Existing expenses and balances will stay the same.
        </Confirm>
      )}
      {modal === "add" && (
        <Dialog
          title={recurring ? "Recurring bill" : "Monthly budget"}
          onClose={close}
          busy={save.isPending}
        >
          <form className="stack" onSubmit={submit}>
            {recurring ? (
              <Field label="Description" name="title" required />
            ) : (
              <Field
                label="Month"
                name="month"
                type="month"
                required
                defaultValue={today().slice(0, 7)}
              />
            )}
            <div className="fields">
              <Field
                label={"Amount · " + group.currency}
                name="amount"
                required
                inputMode="decimal"
                placeholder="0.00"
              />
              <Select label="Category" name="category">
                {!recurring && <option value="">All categories</option>}
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            {recurring && (
              <>
                <Select label="Paid by" name="paidBy" defaultValue={user._id}>
                  {people(group).map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
                <div className="fields">
                  <Select label="Frequency" name="frequency" defaultValue="monthly">
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom days</option>
                  </Select>
                  <Field
                    label="Interval"
                    name="interval"
                    type="number"
                    min={1}
                    max={365}
                    required
                    defaultValue={1}
                  />
                  <Field
                    type="date"
                    label="First due date"
                    name="startDate"
                    required
                    defaultValue={today()}
                  />
                  <Field
                    label="Days of notice"
                    type="number"
                    name="reminderDaysBefore"
                    min={0}
                    required
                    defaultValue={1}
                  />
                </div>
              </>
            )}
            <Actions cancel={close} label={button} save={save} />
          </form>
        </Dialog>
      )}
    </>
  );
}
