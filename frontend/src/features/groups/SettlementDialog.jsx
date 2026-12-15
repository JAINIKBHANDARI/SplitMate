import { useRef, useState } from "react";
import { Check, ExternalLink } from "lucide-react";
import { Actions, Button, Dialog, Field, Money, Notice, Select } from "../../components/ui";
import { api, writeKey } from "../../lib/api";
import { formData, minor, nameOf, people, useSave } from "../../lib/data";
import { useAuth } from "../../providers/auth";
import { Amount } from "../expenses/ExpenseDialog";

export default function SettlementDialog({ group, suggestion, close }) {
  const { user } = useAuth();
  const [amount, setAmount] = useState(
    suggestion?.amountMinor ? String(suggestion.amountMinor / 100) : "",
  );
  const [headers] = useState(writeKey);
  const [from, change] = useState(suggestion?.from || user._id);
  const [error, report] = useState("");
  const busy = useRef(false);
  const save = useSave((data) =>
    api.post("/groups/" + group._id + "/settlements", data, { headers }),
  );
  const s = save.data?.settlement;
  const members = people(group);
  function submit(e) {
    e.preventDefault();
    if (busy.current) return;
    const data = formData(e.currentTarget);
    if (!(minor(amount) > 0)) return report("Enter a positive amount with up to two decimal places.");
    if (data.from === data.to || !data.to) return report("Choose two different members.");
    busy.current = true;
    report("");
    save.mutate(
      { ...data, amountMinor: minor(amount) },
      {
        onSettled: () => {
          busy.current = false;
        },
      },
    );
  }
  return (
    <Dialog
      title={s ? "Settlement recorded" : "Record settlement"}
      onClose={close}
      busy={save.isPending}
    >
      {s ? (
        <div className="stack">
          <h3 className="status positive">
            <Check />
            <Money amount={Math.round(s.amount * 100)} currency={group.currency} />
          </h3>
          <p>
            {s.from.name} to {s.to.name} · {s.status}
          </p>
          <p>SplitMate recorded this entry. No money was transferred.</p>
          {s.upiLink && s.method === "upi" && (
            <a className="btn secondary" href={s.upiLink}>
              Open UPI app <ExternalLink />
            </a>
          )}
          <Button onClick={close}>Done</Button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p>{group.name} · This updates the ledger only. SplitMate doesn’t transfer money.</p>
          <Amount currency={group.currency} value={amount} setValue={setAmount} />
          <div className="fields">
            <Select label="From" name="from" value={from} onChange={(e) => change(e.target.value)}>
              {members.map((p) => (
                <option key={p._id} value={p._id}>
                  {nameOf(p, user)}
                </option>
              ))}
            </Select>
            <Select key={from} label="To" name="to" defaultValue={suggestion?.to} required>
              {members
                .filter((p) => p._id !== from)
                .map((p) => (
                  <option key={p._id} value={p._id}>
                    {nameOf(p, user)}
                  </option>
                ))}
            </Select>
          </div>
          <Select label="Payment method" name="method">
            {group.currency === "INR" && <option value="upi">UPI</option>}
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="card">Card</option>
            <option value="other">Other</option>
          </Select>
          <Select label="Payment status" name="status">
            <option value="completed">Already paid · update balances</option>
            {from === user._id && <option value="sent">Await recipient confirmation</option>}
          </Select>
          <Field label="Transaction reference (optional)" name="transactionRef" />
          <Field name="note" label="Note (optional)" />
          <Notice error={error} />
          <Actions cancel={close} save={save} label="Record settlement" />
        </form>
      )}
    </Dialog>
  );
}
