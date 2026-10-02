import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { fieldErrorsFrom, focusFirstInvalid } from "../../lib/formErrors";
import { money } from "../../lib/format";
import { Button, Modal } from "../../components/ui";

export function SettlementDialog({
  group,
  members,
  open,
  onClose,
  fromUserId,
  toUserId,
  amountMinor,
}) {
  const people = members
    .filter((member) => member.status === "active" && member.userId)
    .map((member) => ({
      id: member.userId._id ?? member.userId.id,
      name: member.userId.name,
    }));

  const [fromUser, setFromUser] = useState(fromUserId || people[0]?.id || "");
  const [toUser, setToUser] = useState(toUserId || people[1]?.id || "");
  const [amount, setAmount] = useState(
    amountMinor ? (amountMinor / 100).toFixed(2) : "",
  );
  const [method, setMethod] = useState("upi");
  const [note, setNote] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [successInfo, setSuccessInfo] = useState(null);

  const client = useQueryClient();

  useEffect(() => {
    if (open) {
      setFromUser(fromUserId || people[0]?.id || "");
      setToUser(toUserId || people[1]?.id || people[0]?.id || "");
      setAmount(amountMinor ? (amountMinor / 100).toFixed(2) : "");
      setMethod("upi");
      setNote("");
      setTransactionRef("");
      setError("");
      setFieldErrors({});
      setSuccessInfo(null);
    }
  }, [open, fromUserId, toUserId, amountMinor, people]);

  const refresh = () => {
    ["balances", "group", "dashboard", "settlements", "activity"].forEach(
      (key) => client.invalidateQueries({ queryKey: [key, group._id] }),
    );
    client.invalidateQueries({ queryKey: ["dashboard"] });
    client.invalidateQueries({ queryKey: ["settlements"] });
  };

  const mutation = useMutation({
    mutationFn: (body) => api.post(`/groups/${group._id}/settlements`, body),
    onSuccess: (data) => {
      refresh();
      setSuccessInfo(data.settlement);
    },
    onError: (issue) => {
      const nextFieldErrors =
        issue instanceof ApiError ? fieldErrorsFrom(issue) : {};
      setFieldErrors(nextFieldErrors);
      setError(
        issue instanceof ApiError
          ? issue.message
          : "Could not record settlement.",
      );
    },
  });

  const payerName = people.find((p) => p.id === fromUser)?.name || "Payer";
  const receiverName = people.find((p) => p.id === toUser)?.name || "Receiver";
  const numAmount = Number(amount || 0);

  return (
    <Modal
      open={open}
      onClose={() => {
        setSuccessInfo(null);
        setError("");
        setFieldErrors({});
        onClose();
      }}
      title="Settle up"
    >
      {successInfo ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-emerald-500/10 p-5 text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2 font-bold text-base">
              <CheckCircle2 className="size-5 text-emerald-500" />
              Payment Recorded Successfully!
            </div>
            <p className="mt-2 text-sm">
              Recorded settlement of{" "}
              <b>
                {money(
                  Math.round(
                    (successInfo.amount || successInfo.amountMinor / 100) * 100,
                  ),
                  group.currency,
                )}
              </b>{" "}
              from <b>{payerName}</b> to <b>{receiverName}</b>.
            </p>
            <p className="mt-1 text-xs opacity-80">
              Group balances and dashboard have been updated immediately.
            </p>
          </div>
          {successInfo.upiLink && (
            <a
              className="inline-flex items-center gap-1.5 text-sm font-bold text-violet underline"
              href={successInfo.upiLink}
              target="_blank"
              rel="noreferrer"
            >
              Open UPI App to pay
            </a>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="default"
              onClick={() => {
                setSuccessInfo(null);
                onClose();
              }}
            >
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const minor = Math.round(Number(amount) * 100);
            const localErrors = {};
            if (!fromUser) localErrors.fromUserId = "Choose who is paying.";
            if (!toUser) localErrors.toUserId = "Choose who receives.";
            if (fromUser === toUser)
              localErrors.toUserId = "Choose two different members.";
            if (!Number.isSafeInteger(minor) || minor <= 0)
              localErrors.amount = "Amount must be greater than zero.";
            if (Object.keys(localErrors).length) {
              setFieldErrors(localErrors);
              setError("Please fix the errors below");
              focusFirstInvalid(event.currentTarget, localErrors);
              return;
            }
            setFieldErrors({});
            setError("");
            mutation.mutate({
              fromUserId: fromUser,
              toUserId: toUser,
              amountMinor: minor,
              amount: Number((minor / 100).toFixed(2)),
              method,
              transactionRef: transactionRef || undefined,
              note: note || undefined,
              status: "completed",
            });
          }}
        >
          <div className="rounded-xl bg-violet/5 p-3 flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {payerName}
            </span>
            <div className="flex items-center gap-1 text-xs font-semibold text-violet">
              <span>pays</span>
              <ArrowRight className="size-3.5" />
            </div>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {receiverName}
            </span>
            <span className="font-bold text-violet">
              {numAmount > 0 ? money(Math.round(numAmount * 100), group.currency) : "₹0.00"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1.5 block text-sm font-semibold">Who paid? (From)</span>
              <select
                name="fromUserId"
                value={fromUser}
                onChange={(e) => setFromUser(e.target.value)}
                className={`field ${fieldErrors.fromUserId ? "border-rose-500" : ""}`}
                aria-invalid={Boolean(fieldErrors.fromUserId)}
              >
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
              {fieldErrors.fromUserId && (
                <small className="mt-1.5 block text-sm text-rose-600">
                  {fieldErrors.fromUserId}
                </small>
              )}
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold">Who received? (To)</span>
              <select
                name="toUserId"
                value={toUser}
                onChange={(e) => setToUser(e.target.value)}
                className={`field ${fieldErrors.toUserId ? "border-rose-500" : ""}`}
                aria-invalid={Boolean(fieldErrors.toUserId)}
              >
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
              {fieldErrors.toUserId && (
                <small className="mt-1.5 block text-sm text-rose-600">
                  {fieldErrors.toUserId}
                </small>
              )}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1.5 block text-sm font-semibold">Amount</span>
              <div className="relative">
                <span className="absolute left-3 top-3 text-sm text-slate-400">₹</span>
                <input
                  required
                  name="amount"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={`field pl-7 ${fieldErrors.amount ? "border-rose-500" : ""}`}
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-invalid={Boolean(fieldErrors.amount)}
                />
              </div>
              {fieldErrors.amount && (
                <small className="mt-1.5 block text-sm text-rose-600">
                  {fieldErrors.amount}
                </small>
              )}
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold">Payment Method</span>
              <select
                name="method"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="field"
              >
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank">Bank transfer</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Transaction ref <small className="font-normal text-slate-400">Optional</small>
              </span>
              <input
                name="transactionRef"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                className="field"
                placeholder="e.g. UPI Ref / Cheque no."
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Note <small className="font-normal text-slate-400">Optional</small>
              </span>
              <input
                name="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="field"
                placeholder="Settled in full"
              />
            </label>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-500/10">
              {fieldErrors.form || error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={mutation.isPending} type="submit">
              Confirm Settlement
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
