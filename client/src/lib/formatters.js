export const formatPHP = (amount) => {
  if (amount == null) return "PHP 0.00";

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "-";

  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(dateStr));
};

export const formatRelativeTime = (dateStr) => {
  if (!dateStr) return "-";

  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

export const daysPastDue = (dueDateStr) => {
  if (!dueDateStr) return 0;

  const due = new Date(dueDateStr);
  const today = new Date();
  const diff = Math.floor((today - due) / 86400000);
  return diff > 0 ? diff : 0;
};

export const periodLabel = (month, year) => {
  return new Date(year, month - 1).toLocaleString("en-PH", {
    month: "long",
    year: "numeric",
  });
};

export const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  gcash: "GCash",
  maya: "Maya",
  bpi: "BPI",
  bank_transfer: "Bank Transfer",
  paymongo: "PayMongo",
  xendit: "Xendit",
  other: "Other",
};
