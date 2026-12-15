import { useRef, useState } from "react";
import {
  Car,
  Clapperboard,
  HeartPulse,
  House,
  Lightbulb,
  Paperclip,
  ReceiptText,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { Actions, Choice, Dialog, Field, Notice, Select } from "../../components/ui";
import { api, writeKey } from "../../lib/api";
import { categories, formData, minor, nameOf, people, today, useSave } from "../../lib/data";
import { money } from "../../lib/format";
import { nextDate, preview } from "../../lib/split";
import { useAuth } from "../../providers/auth";

export function ExpenseMark({ category }) {
  const index = categories.indexOf(category);
  const Icon =
    [Utensils, Car, House, Lightbulb, Clapperboard, ShoppingBag, HeartPulse][index] || ReceiptText;
  return (
    <span className={"tile category-" + index}>
      <Icon />
    </span>
  );
}
export function Amount({ currency, value, setValue }) {
  const symbol = money(0, currency).replace(/[0-9.,\s]/g, "");
  return (
    <label className="amount-field">
      <span>Amount · {currency}</span>
      <span style={{ "--digits": Math.max(6, value.length + 2) }}>
        <span aria-hidden="true">{symbol}</span>
        <input
          aria-label="Amount"
          type="text"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          data-focus
          placeholder="0.00"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
        />
      </span>
    </label>
  );
}
const readFile = (file) =>
  new Promise((resolve, reject) => {
    if (file.size > 2 * 1024 * 1024) return reject(new Error("Receipt exceeds 2 MB."));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsDataURL(file);
  });
export function ExpenseDialog({ groups, group: single, expense, close, rule }) {
  const [draftAmount, rememberAmount] = useState("");
  const [id, select] = useState((single || groups[0])._id);
  const group = single || groups.find((g) => g._id === id);
  const [busy, lock] = useState(false);
  return (
    <Dialog title={expense ? "Edit expense" : "Add expense"} onClose={close} busy={busy}>
      <ExpenseForm
        key={id}
        {...{ groups, group, select, expense, close, rule, lock, draftAmount, rememberAmount }}
      />
    </Dialog>
  );
}
function ExpenseForm({
  groups,
  group,
  select,
  expense,
  close,
  rule,
  lock,
  draftAmount,
  rememberAmount,
}) {
  const { user } = useAuth();
  const [initialAmount, change] = useState(() =>
    expense || rule ? String((expense || rule).amountMinor / 100) : "",
  );
  const amount = groups ? draftAmount : initialAmount;
  const legacy = expense?.splitType === "percentage" && expense.splits.some((s) => s.input == null);
  const [method, setMethod] = useState(
    legacy ? "exact" : expense?.splitType || rule?.splitType || "equal",
  );
  const [rows, update] = useState(() => {
    const members = people(group);
    const original = expense?.splits || rule?.splits || [];
    const userId = (s) => s.user?._id || s.user;
    const order = [...new Set([...original.map(userId), ...members.map((u) => u._id)])];
    return order
      .map((id) => {
        const person = members.find((u) => u._id === id);
        const row = original.find((s) => userId(s) === id);
        return {
          person,
          id,
          included: !original.length || !!row,
          value: row ? String(row.input ?? row.amountOwed) : "",
        };
      })
      .filter((r) => r.person);
  });
  const [recur, repeat] = useState(false);
  const [file, attach] = useState(null);
  const [error, report] = useState("");
  const [headers] = useState(writeKey);
  const guard = useRef(false);
  const active = rows.filter((r) => r.included);
  const total = minor(amount);
  const result = preview(total, method, active);
  const path = "/groups/" + group._id;
  const [warning, warn] = useState("");
  const save = useSave(
    async (fields) => {
      const payload = {
        ruleId: rule?._id,
        occurrence: rule?.nextOccurrenceDate,
        title: fields.title,
        category: fields.category,
        paidBy: fields.paidBy,
        expenseDate: fields.date,
        amountMinor: total,
        splitType: method,
        note: fields.note,
        splits: active.map((r) => ({
          user: r.id,
          amountOwed: method === "equal" ? undefined : Number(r.value),
        })),
      };
      // Older percentage records contain only the allocated amounts. A metadata edit
      // should keep the original split type when no allocation has changed.
      if (
        legacy &&
        method === "exact" &&
        total === expense.amountMinor &&
        active.length === expense.splits.length &&
        active.every(
          (r, i) =>
            r.id === expense.splits[i].user?._id &&
            minor(r.value) === Math.round(expense.splits[i].amountOwed * 100),
        )
      ) {
        delete payload.splits;
        delete payload.splitType;
      }
      if (file) payload.receipt = await readFile(file);
      if (expense) await api.patch(path + "/expenses/" + expense._id, payload);
      else await api.post(path + "/expenses", payload, { headers });
      try {
        if (recur)
          await api.post(path + "/recurring", {
            ...payload,
            receipt: undefined,
            frequency: fields.frequency,
            interval: Number(fields.interval),
            startDate: nextDate(fields.date, fields.frequency, Number(fields.interval)),
          });
        if (rule)
          await api.patch(path + "/recurring/" + rule._id, {
            status: "active",
            nextOccurrenceDate: nextDate(rule.nextOccurrenceDate, rule.frequency, rule.interval),
          });
      } catch {
        return "Expense saved, but the recurring schedule could not be updated. Check Recurring before adding it again.";
      }
    },
    (message) => {
      if (message) warn(message);
      else close();
    },
  );
  function submit(e) {
    e.preventDefault();
    if (guard.current) return;
    const fields = formData(e.currentTarget);
    if (result.error || !fields.title.trim()) {
      report(result.error || "Enter a description.");
      return;
    }
    guard.current = true;
    lock(true);
    report("");
    save.mutate(fields, {
      onSettled: () => {
        guard.current = false;
        lock(false);
      },
    });
  }
  const patch = (id, changes) => {
    update(rows.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    report("");
  };
  if (warning) return <Notice>{warning}</Notice>;
  return (
    <form className="stack expense-form" onSubmit={submit}>
      <Amount
        currency={group.currency}
        value={amount}
        setValue={(v) => {
          if (groups) rememberAmount(v);
          else change(v);
          report("");
        }}
      />
      {groups?.length > 1 && (
        <Select
          label="Group"
          value={group._id}
          disabled={save.isPending}
          onChange={(e) => select(e.target.value)}
        >
          {groups.map((g) => (
            <option key={g._id} value={g._id}>
              {g.name}
            </option>
          ))}
        </Select>
      )}
      <Field
        name="title"
        label="Description"
        placeholder="Dinner at Blue Tokai"
        defaultValue={expense?.title || rule?.title}
        required
      />
      <div className="fields">
        <Select
          label="Paid by"
          name="paidBy"
          defaultValue={expense?.paidBy?._id || rule?.paidBy || user._id}
        >
          {people(group).map((p) => (
            <option key={p._id} value={p._id}>
              {nameOf(p, user)}
            </option>
          ))}
        </Select>
        <Select
          label="Category"
          name="category"
          defaultValue={expense?.category || rule?.category || "Food"}
        >
          {[...new Set([...categories, expense?.category, rule?.category])]
            .filter(Boolean)
            .map((c) => (
              <option key={c}>{c}</option>
            ))}
        </Select>
        <Field
          label="Date"
          name="date"
          type="date"
          required
          defaultValue={(expense?.expenseDate || rule?.nextOccurrenceDate || today()).slice(0, 10)}
        />
        <Field
          label="Note (optional)"
          name="note"
          placeholder="Add details"
          defaultValue={expense?.note}
        />
      </div>
      <fieldset className="participants">
        <legend>
          Split between {active.length} {active.length === 1 ? "person" : "people"}
        </legend>
        <Choice
          label="Split method"
          options={{ equal: "Equal", exact: "Exact", percentage: "Percent", shares: "Shares" }}
          value={method}
          onChange={(m) => {
            setMethod(m);
            report("");
            update(rows.map((r) => ({ ...r, value: m === "shares" ? "1" : "" })));
          }}
        />
        {legacy && (
          <small>
            This older bill saved amounts only. Edit the exact shares or enter new percentages.
          </small>
        )}
        {rows.map((r) => {
          const name = nameOf(r.person, user);
          const i = active.indexOf(r);
          const unit =
            method === "percentage" ? "%" : method === "shares" ? "shares" : group.currency;
          return (
            <div className="participant" key={r.id}>
              <label className="check grow">
                <input
                  type="checkbox"
                  checked={r.included}
                  onChange={(e) => patch(r.id, { included: e.target.checked })}
                />
                {name}
              </label>
              {method !== "equal" && r.included && (
                <input
                  className="field"
                  aria-label={name + " " + unit}
                  inputMode="decimal"
                  placeholder={unit}
                  value={r.value}
                  onChange={(e) => patch(r.id, { value: e.target.value })}
                />
              )}
              <span className="share">
                {i >= 0 && result.parts ? money(result.parts[i], group.currency) : "—"}
              </span>
            </div>
          );
        })}
        {amount && result.error && !error && <small aria-live="polite">{result.error}</small>}
      </fieldset>
      <details className="extras">
        <summary>
          <Paperclip />
          Receipt{!rule && !expense ? " & recurring options" : ""}
        </summary>
        <div className="stack">
          <Field
            type="file"
            label="Receipt (PNG, JPEG or PDF up to 2 MB)"
            accept="image/jpeg,image/png,application/pdf"
            onChange={(e) => attach(e.target.files[0])}
          />
          {!rule && !expense && (
            <label className="check">
              <input type="checkbox" checked={recur} onChange={(e) => repeat(e.target.checked)} />
              Make recurring
            </label>
          )}
          {recur && (
            <>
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
                  required
                  defaultValue={1}
                  min={1}
                  max={365}
                />
              </div>
              <small>
                The next bill will use this split. Review and confirm each expense before it counts.
              </small>
            </>
          )}
        </div>
      </details>
      <Notice error={error} />
      <Actions cancel={close} save={save} label={expense ? "Save changes" : "Save expense"} />
    </form>
  );
}
