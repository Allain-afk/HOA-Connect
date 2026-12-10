import { CalendarDays, MapPin, Megaphone } from "lucide-react";
import { Card, CardHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { formatDate } from "../../lib/formatters";
import { PageHeading } from "./PortalShell";
import { formatDateTime } from "./portalHelpers";

function DateTile({ value }) {
  const date = new Date(value);
  return (
    <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-md bg-teal-50 text-teal-800" aria-hidden="true">
      <span className="text-[11px] font-semibold uppercase">{date.toLocaleString("en-PH", { month: "short" })}</span>
      <span className="font-display text-xl font-bold leading-none">{date.getDate()}</span>
    </span>
  );
}

export function CommunityView({ posts }) {
  const body = (items, empty, render) => {
    if (posts.error) return <ErrorState title="Could not load posts" error={posts.error} onRetry={posts.refetch} />;
    if (posts.isLoading) return <ListSkeleton rows={3} label="Loading posts" />;
    if (items.length === 0) return empty;
    return <ul className="divide-y divide-slate-100">{items.map(render)}</ul>;
  };

  return (
    <>
      <PageHeading title="Community" description="Announcements and upcoming events from your HOA." />
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Announcements" />
          {body(posts.announcements, <EmptyState icon={Megaphone} title="No announcements right now" />, (post) => (
            <li key={post.id} className="px-4 py-4 sm:px-5">
              <h3 className="break-words text-base font-semibold text-slate-900">{post.title}</h3>
              <p className="mt-0.5 text-xs text-slate-500">Posted {formatDate(post.created_at)}</p>
              {post.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{post.description}</p>}
            </li>
          ))}
        </Card>
        <Card className="overflow-hidden">
          <CardHeader title="Upcoming events" />
          {body(posts.events, <EmptyState icon={CalendarDays} title="No upcoming events" />, (post) => (
            <li key={post.id} className="flex gap-3 px-4 py-4 sm:px-5">
              <DateTile value={post.event_start} />
              <div className="min-w-0">
                <h3 className="break-words text-sm font-semibold text-slate-900">{post.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  {formatDateTime(post.event_start)}
                  {post.event_end ? ` – ${formatDateTime(post.event_end)}` : ""}
                </p>
                {post.location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {post.location}
                  </p>
                )}
                {post.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{post.description}</p>}
              </div>
            </li>
          ))}
        </Card>
      </div>
    </>
  );
}
