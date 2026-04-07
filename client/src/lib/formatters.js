/** Format a number as Philippine Peso */
export const formatPHP = (amount) => {
  if (amount == null) return "₱0.00";
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(amount);
};

/** Format a date string to readable PH format */
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(dateStr));
};

/** Format a date string to relative time (e.g. "2 days ago") */
export const formatRelativeTime = (dateStr) => {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

/** Get days past due (positive = overdue) */
export const daysPastDue = (dueDateStr) => {
  if (!dueDateStr) return 0;
  const due = new Date(dueDateStr);
  const today = new Date();
  const diff = Math.floor((today - due) / 86400000);
  return diff > 0 ? diff : 0;
};

/** Human-readable billing period label */
export const periodLabel = (month, year) => {
  return new Date(year, month - 1).toLocaleString("en-PH", {
    month: "long",
    year: "numeric",
  });
};

/** Payment method display labels */
export const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  gcash: "GCash",
  bank_transfer: "Bank Transfer",
  paymongo: "PayMongo",
  xendit: "Xendit",
  other: "Other",
};
