// Parse only decimal currency inputs and reject values the API can't round-trip.
export function minor(v) {
  const text = String(v);
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return NaN;
  const [major, fraction = ""] = text.split(".");
  const cents = Number(major + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && Math.round((cents / 100) * 100) === cents ? cents : NaN;
}

// Convert finite decimal weights to a common integer scale before flooring.
// Floating point division can turn 29 of 100 cents into 28.999... cents.
function proportionalParts(cents, values, percentage) {
  const decimals = values.map((value) => {
    const [digits, exponent] = value.toExponential().split("e");
    const coefficient = digits.replace(".", "");
    return { units: BigInt(coefficient), places: coefficient.length - 1 - Number(exponent) };
  });
  const scale = decimals.reduce((max, d) => Math.max(max, d.places), 0);
  const weights = decimals.map((d) => d.units * 10n ** BigInt(scale - d.places));
  const denominator = percentage
    ? 100n * 10n ** BigInt(scale)
    : weights.reduce((a, b) => a + b, 0n);
  return weights.map((w) => Number((BigInt(cents) * w) / denominator));
}

// Match resolveSplits on the server, including who receives the remainder.
export function preview(total, method, rows) {
  if (!Number.isSafeInteger(total) || total <= 0)
    return { error: "Enter a positive amount with up to two decimal places." };
  if (!rows.length) return { error: "Choose at least one participant." };
  const values = rows.map((r) => (method === "exact" ? minor(r.value) : Number(r.value)));
  const sum = values.reduce((a, b) => a + b, 0);
  if (
    method !== "equal" &&
    (!Number.isFinite(sum) || rows.some((r, i) => !String(r.value).trim() || values[i] < 0))
  )
    return { error: "Check the value for each participant." };
  if (method === "exact" && sum !== total)
    return { error: "Exact amounts must add up to the full amount." };
  if (method === "percentage" && Math.abs(sum - 100) > 0.01)
    return { error: "Percentages must add up to 100." };
  if (method === "shares" && values.some((n) => n <= 0))
    return { error: "Each weight must be greater than zero." };
  const parts =
    method === "equal"
      ? values.map(() => Math.floor(total / rows.length))
      : method === "exact"
        ? values
        : proportionalParts(total, values, method === "percentage");
  parts[0] += total - parts.reduce((a, b) => a + b, 0);
  if (parts[0] < 0) return { error: "Percentages must add up to 100." };
  return { parts };
}
export function nextDate(date, frequency, interval) {
  const d = new Date(date);
  if (frequency === "monthly") {
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + interval, 1);
    d.setUTCDate(
      Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()),
    );
  } else d.setUTCDate(d.getUTCDate() + interval * (frequency === "weekly" ? 7 : 1));
  return d.toISOString().slice(0, 10);
}
