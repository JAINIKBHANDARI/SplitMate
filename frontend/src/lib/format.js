const formats = new Map();
export function money(minor, currency = "INR") {
  if (!formats.has(currency)) {
    try {
      formats.set(
        currency,
        new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
      );
    } catch {
      return String(currency) + " " + (Number(minor) / 100).toFixed(2);
    }
  }
  return formats.get(currency).format(Number(minor) / 100);
}
export const compactMoney = (minor, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format((Number(minor) || 0) / 100);
export const initials = (name) =>
  (name ?? "?")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
export const dateLabel = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
export const relativeTime = (value) => {
  const minutes = Math.round((Date.now() - +new Date(value)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
};
