function toPeriodIndex(invoice) {
  const year = Number(invoice?.period_year ?? 0);
  const month = Number(invoice?.period_month ?? 1);
  return year * 12 + (month - 1);
}

export function compareInvoicesByClosestPeriod(a, b, now = new Date()) {
  const currentPeriodIndex = now.getFullYear() * 12 + now.getMonth();

  const aIndex = toPeriodIndex(a);
  const bIndex = toPeriodIndex(b);

  const aDistance = Math.abs(aIndex - currentPeriodIndex);
  const bDistance = Math.abs(bIndex - currentPeriodIndex);

  if (aDistance !== bDistance) return aDistance - bDistance;

  const aIsPresentOrPast = aIndex <= currentPeriodIndex;
  const bIsPresentOrPast = bIndex <= currentPeriodIndex;

  if (aIsPresentOrPast !== bIsPresentOrPast) {
    return aIsPresentOrPast ? -1 : 1;
  }

  if (aIndex !== bIndex) return aIndex - bIndex;

  const aDue = a?.due_date ? new Date(a.due_date).getTime() : Number.POSITIVE_INFINITY;
  const bDue = b?.due_date ? new Date(b.due_date).getTime() : Number.POSITIVE_INFINITY;
  return aDue - bDue;
}

export function getClosestInvoiceToCurrentPeriod(invoices, now = new Date()) {
  if (!Array.isArray(invoices) || invoices.length === 0) return null;
  const sorted = [...invoices].sort((a, b) => compareInvoicesByClosestPeriod(a, b, now));
  return sorted[0] ?? null;
}

export function sortInvoicesByClosestPeriod(invoices, now = new Date()) {
  if (!Array.isArray(invoices) || invoices.length === 0) return [];
  return [...invoices].sort((a, b) => compareInvoicesByClosestPeriod(a, b, now));
}