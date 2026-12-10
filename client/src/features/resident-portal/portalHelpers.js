import { invoiceRemaining } from "../../lib/billing";

export const PORTAL_VIEWS = ["home", "billing", "requests", "community"];
export const OPEN_STATUSES = ["pending", "overdue", "partial"];
export const ACTIVE_REQUEST_STATUSES = ["open", "in_progress"];

export const isOpenInvoice = (invoice) => OPEN_STATUSES.includes(invoice.status) && invoiceRemaining(invoice) > 0;

export function isPastDue(invoice, now = new Date()) {
  return isOpenInvoice(invoice) && invoice.due_date < now.toLocaleDateString("en-CA");
}

export function formatDateTime(value) {
  if (!value) return "TBA";
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}
