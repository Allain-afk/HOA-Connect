import { createElement } from "react";
import { ArrowRight, Bell, CalendarDays, Check, Megaphone, Wallet, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton, Skeleton } from "../../components/ui/States";
import { focusRing, focusRingDark } from "../../components/ui/tokens";
import { billingSummary } from "../../lib/billing";
import { formatDate, formatPHP } from "../../lib/formatters";
import { cn } from "../../lib/utils";
import { ACTIVE_REQUEST_STATUSES, formatDateTime, greeting, isPastDue } from "./portalHelpers";
import { RequestItem } from "./RequestItem";

function BalanceCard({ resident, invoices, onPay }) {
  if (invoices.error) {
    return (
      <Card>
        <ErrorState title="Billing information unavailable" error={invoices.error} onRetry={invoices.refetch} />
      </Card>
    );
  }

  const rows = invoices.data ?? [];
  const summary = billingSummary(rows);
  const overdue = rows.some((invoice) => isPastDue(invoice));
  const state = overdue
    ? { label: "Overdue", style: "bg-red-100 text-red-800" }
    : summary.outstanding > 0
      ? { label: "Payment due", style: "bg-amber-100 text-amber-900" }
      : { label: rows.length ? "All paid" : "No invoices yet", style: "bg-teal-100 text-teal-900" };

  const stats = [
    ["This month’s balance", formatPHP(summary.currentMonth)],
    ["Paid this year", formatPHP(summary.paidThisYear)],
    ["Monthly dues", formatPHP(resident.monthly_dues)],
  ];

  return (
    <section aria-label="Account balance" aria-busy={invoices.isLoading} className="overflow-hidden rounded-xl bg-slate-900 text-white">
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-slate-300">Total outstanding balance</h2>
          {!invoices.isLoading && <span className={cn("rounded px-2 py-1 text-xs font-semibold", state.style)}>{state.label}</span>}
        </div>
        {invoices.isLoading ? (
          <Skeleton className="mt-3 h-12 w-56 bg-white/10" />
        ) : (
          <p className="mt-2 break-words font-display text-4xl font-bold tabular-nums tracking-tight sm:text-5xl">{formatPHP(summary.outstanding)}</p>
        )}
        <p className="mt-2 text-sm text-slate-300">
          {summary.openCount
            ? `${summary.openCount} unpaid invoice${summary.openCount === 1 ? "" : "s"} · earliest due ${formatDate(summary.dueDate)}`
            : "Nothing is owed on the invoices issued to your unit."}
        </p>
        <div className="mt-5 flex flex-col gap-2 min-[420px]:flex-row">
          {summary.openCount > 0 && (
            <Button size="lg" className={focusRingDark} onClick={() => onPay()}>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Pay dues
            </Button>
          )}
          <Link
            to="/portal?view=billing"
            className={cn("inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-white/20 px-4 text-sm font-medium hover:bg-white/10", focusRingDark)}
          >
            View invoices
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <dl className="grid grid-cols-1 divide-y divide-white/10 border-t border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {stats.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 px-5 py-3 sm:block sm:px-7 sm:py-4">
            <dt className="text-xs text-slate-300">{label}</dt>
            <dd className="font-display text-base font-semibold tabular-nums sm:mt-1 sm:text-lg">{invoices.isLoading ? "—" : value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function QuickAction({ icon, label, hint, ...props }) {
  const Element = props.to ? Link : "button";
  return (
    <Element
      {...(props.to ? {} : { type: "button" })}
      {...props}
      className={cn("flex min-h-[5.5rem] flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white p-3 text-center transition-colors hover:border-primary-300 hover:bg-primary-50/40 sm:flex-row sm:justify-start sm:gap-3 sm:p-4 sm:text-left", focusRing)}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-700">
        {createElement(icon, { className: "h-5 w-5", "aria-hidden": true })}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-900">{label}</span>
        <span className="hidden text-xs text-slate-500 sm:block">{hint}</span>
      </span>
    </Element>
  );
}

const SeeAll = ({ to, children }) => (
  <Button variant="ghost" size="sm" asChild>
    <Link to={to}>{children}</Link>
  </Button>
);

export function HomeView({ resident, invoices, requests, notices, posts, onDismiss, onPay, onNewRequest }) {
  const active = (requests.data ?? []).filter((request) => ACTIVE_REQUEST_STATUSES.includes(request.status));
  const latest = posts.announcements[0];
  const nextEvent = posts.events[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {greeting()}, {resident.owner_name?.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-600">Here is where Unit {resident.unit_number} stands today.</p>
      </div>

      <BalanceCard resident={resident} invoices={invoices} onPay={onPay} />

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <QuickAction icon={Wallet} label="Pay dues" hint="Amount and how to pay" onClick={() => onPay()} />
        <QuickAction icon={Wrench} label="Report issue" hint="Request maintenance" onClick={onNewRequest} />
        <QuickAction icon={CalendarDays} label="Community" hint="News and events" to="/portal?view=community" />
      </div>

      {notices.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader title={`Notices from your HOA (${notices.length})`} description="Mark a notice as read once you have seen it." />
          <ul className="divide-y divide-slate-100">
            {notices.slice(0, 3).map((notice) => (
              <li key={notice.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{notice.title}</p>
                  <p className="mt-0.5 break-words text-sm text-slate-700">{notice.message}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatDate(notice.created_at)}</p>
                </div>
                <Button variant="secondary" size="icon" className="h-10 w-10" onClick={() => onDismiss(notice.id)} aria-label={`Mark "${notice.title}" as read`}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader title="Active requests" action={<SeeAll to="/portal?view=requests">All requests</SeeAll>} />
          {requests.error ? (
            <ErrorState error={requests.error} onRetry={requests.refetch} />
          ) : requests.isLoading ? (
            <ListSkeleton rows={2} label="Loading requests" />
          ) : active.length === 0 ? (
            <EmptyState icon={Wrench} title="Nothing in progress" description="Report a repair and track it here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {active.slice(0, 3).map((request) => (
                <RequestItem key={request.id} request={request} />
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Community" action={<SeeAll to="/portal?view=community">See all</SeeAll>} />
          {posts.error ? (
            <ErrorState error={posts.error} onRetry={posts.refetch} />
          ) : posts.isLoading ? (
            <ListSkeleton rows={2} label="Loading community posts" />
          ) : !latest && !nextEvent ? (
            <EmptyState icon={Megaphone} title="Nothing posted right now" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {nextEvent && (
                <li className="px-4 py-4 sm:px-5">
                  <p className="text-xs font-semibold text-teal-700">Next event · {formatDateTime(nextEvent.event_start)}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{nextEvent.title}</p>
                  {nextEvent.location && <p className="mt-0.5 text-xs text-slate-500">{nextEvent.location}</p>}
                </li>
              )}
              {latest && (
                <li className="px-4 py-4 sm:px-5">
                  <p className="text-xs font-semibold text-primary-700">Announcement · {formatDate(latest.created_at)}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{latest.title}</p>
                  {latest.description && <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{latest.description}</p>}
                </li>
              )}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
