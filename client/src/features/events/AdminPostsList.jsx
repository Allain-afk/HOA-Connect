import { useMemo, useState } from "react";
import { Plus, Megaphone, Calendar, MoreHorizontal, Pencil, Trash2, Archive, Ban } from "lucide-react";
import { toast } from "sonner";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AppShell } from "../../components/layout/AppShell";
import { Card, CardContent } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/Table";
import { cn } from "../../lib/utils";
import {
  useCommunityPosts,
  useUpdatePost,
  useDeletePost,
} from "./useCommunityPosts";
import {
  KIND_EVENT,
  KIND_ANNOUNCEMENT,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_ARCHIVED,
  KIND_CHIP_CLASSES,
  STATUS_PILL_CLASSES,
  formatPostWhen,
  cancelVerbFor,
  cancelPastTenseFor,
} from "./eventPostHelpers";
import { PostFormModal } from "./PostFormModal";

const KIND_TABS = [
  { value: "all",                label: "All"           },
  { value: KIND_EVENT,           label: "Events"        },
  { value: KIND_ANNOUNCEMENT,    label: "Announcements" },
];

const STATUS_TABS = [
  { value: "all",              label: "All"       },
  { value: STATUS_ACTIVE,      label: "Active"    },
  { value: STATUS_CANCELLED,   label: "Cancelled" },
  { value: STATUS_ARCHIVED,    label: "Archived"  },
];

function KindChip({ kind }) {
  const Icon = kind === KIND_EVENT ? Calendar : Megaphone;
  const label = kind === KIND_EVENT ? "Event" : "Announcement";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        KIND_CHIP_CLASSES[kind]
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}

function StatusPill({ status }) {
  const label = status === STATUS_ACTIVE ? "Active" : status === STATUS_CANCELLED ? "Cancelled" : "Archived";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        STATUS_PILL_CLASSES[status]
      )}
    >
      {label}
    </span>
  );
}

export default function AdminPostsList() {
  const { data: posts = [], isLoading, error } = useCommunityPosts();
  const update = useUpdatePost();
  const remove = useDeletePost();

  const [kindFilter, setKindFilter]     = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editTarget, setEditTarget]     = useState(null);     // null = closed; object = edit; "new" = create
  const isModalOpen = editTarget !== null;

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (kindFilter !== "all" && p.kind !== kindFilter) return false;
      if (statusFilter === "all") {
        // 'All' inside the page still hides archived (matches the query default).
        return p.status !== STATUS_ARCHIVED;
      }
      return p.status === statusFilter;
    });
  }, [posts, kindFilter, statusFilter]);

  const counts = useMemo(() => {
    const c = {
      kind:   { all: 0, [KIND_EVENT]: 0, [KIND_ANNOUNCEMENT]: 0 },
      status: { all: 0, [STATUS_ACTIVE]: 0, [STATUS_CANCELLED]: 0, [STATUS_ARCHIVED]: 0 },
    };
    posts.forEach((p) => {
      c.kind.all += 1;
      c.kind[p.kind] = (c.kind[p.kind] ?? 0) + 1;
      // counts.status.all reflects what's visible under the "All" status tab,
      // which hides archived to match the `filtered` rule.
      if (p.status !== STATUS_ARCHIVED) c.status.all += 1;
      c.status[p.status] = (c.status[p.status] ?? 0) + 1;
    });
    return c;
  }, [posts]);

  async function setStatus(post, nextStatus) {
    try {
      await update.mutateAsync({ id: post.id, patch: { kind: post.kind, status: nextStatus } });
      toast.success(
        nextStatus === STATUS_CANCELLED
          ? cancelPastTenseFor(post.kind)
          : nextStatus === STATUS_ARCHIVED
            ? "Archived"
            : "Reactivated"
      );
    } catch (err) {
      toast.error("Could not update post", { description: err.message });
    }
  }

  async function hardDelete(post) {
    if (!window.confirm(`Permanently delete "${post.title}"? This cannot be undone.`)) return;
    try {
      await remove.mutateAsync(post.id);
      toast.success("Post deleted");
    } catch (err) {
      toast.error("Could not delete post", { description: err.message });
    }
  }

  const headerActions = (
    <Button size="sm" onClick={() => setEditTarget("new")}>
      <Plus className="h-4 w-4" />
      New Post
    </Button>
  );

  return (
    <AppShell
      title="Events & Announcements"
      subtitle="Post community events and announcements visible to residents in the portal."
      actions={headerActions}
    >
      <div className="space-y-4">
        {/* Kind filter strip */}
        <div className="flex flex-wrap items-center gap-2">
          {KIND_TABS.map((tab) => {
            const active = kindFilter === tab.value;
            const count = counts.kind[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setKindFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all",
                  active
                    ? "bg-primary-600 text-white border-primary-600 shadow-blue-sm"
                    : "bg-white text-muted-foreground border-border hover:border-primary-200 hover:text-foreground"
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 py-px text-[10px] font-semibold", active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Status filter strip */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const count = counts.status[tab.value] ?? 0;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium border transition-all",
                  active
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-muted-foreground border-border hover:border-slate-300"
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 py-px text-[10px] font-semibold", active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body — loading / error / empty / list */}
        {isLoading ? (
          <Card className="overflow-hidden border-primary-100/60 shadow-sm">
            <CardContent className="space-y-3 p-5">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </CardContent>
          </Card>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <p className="font-semibold">Could not load posts</p>
            <p className="mt-1 text-xs">{error.message}</p>
          </div>
        ) : filtered.length === 0 ? (
          <Card className="border-primary-100/60 shadow-sm">
            <CardContent className="p-0">
              <EmptyState
                icon={Megaphone}
                title={kindFilter === "all" && statusFilter === "all" ? "Nothing posted yet" : "No matches"}
                description={
                  kindFilter === "all" && statusFilter === "all"
                    ? 'Click "New Post" to add an event or announcement.'
                    : "No posts match the current filters."
                }
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {/* MOBILE card list */}
            <div className="space-y-3 sm:hidden">
              {filtered.map((p) => (
                <Card key={p.id} className="overflow-hidden border-primary-100/60 shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <KindChip kind={p.kind} />
                      <StatusPill status={p.status} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{p.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatPostWhen(p)}{p.kind === KIND_EVENT && p.location ? ` · ${p.location}` : ""}</p>
                      {p.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 border-t border-primary-100/50 pt-3">
                      <Button size="sm" variant="blue-soft" className="h-8 flex-1" onClick={() => setEditTarget(p)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      {p.status === STATUS_ACTIVE && (
                        <Button size="sm" variant="outline" className="h-8 flex-1" onClick={() => setStatus(p, STATUS_CANCELLED)}>
                          <Ban className="h-3.5 w-3.5" /> {cancelVerbFor(p.kind)}
                        </Button>
                      )}
                      <PostKebab post={p} onArchive={() => setStatus(p, STATUS_ARCHIVED)} onDelete={() => hardDelete(p)} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* DESKTOP table */}
            <Card className="hidden overflow-hidden border-primary-100/60 shadow-sm sm:block">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-primary-50/50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6 font-semibold text-primary-800">Kind</TableHead>
                      <TableHead className="font-semibold text-primary-800">Title</TableHead>
                      <TableHead className="hidden font-semibold text-primary-800 md:table-cell">When</TableHead>
                      <TableHead className="font-semibold text-primary-800">Status</TableHead>
                      <TableHead className="pr-6 text-right font-semibold text-primary-800">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((p) => (
                      <TableRow key={p.id} className="hover:bg-primary-50/30">
                        <TableCell className="pl-6"><KindChip kind={p.kind} /></TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{p.title}</p>
                          {p.kind === KIND_EVENT && p.location && (
                            <p className="text-xs text-muted-foreground mt-0.5">{p.location}</p>
                          )}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground md:table-cell">
                          {formatPostWhen(p)}
                        </TableCell>
                        <TableCell><StatusPill status={p.status} /></TableCell>
                        <TableCell className="pr-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="blue-soft" className="h-7" onClick={() => setEditTarget(p)}>
                              Edit
                            </Button>
                            {p.status === STATUS_ACTIVE && (
                              <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(p, STATUS_CANCELLED)}>
                                {cancelVerbFor(p.kind)}
                              </Button>
                            )}
                            <PostKebab post={p} onArchive={() => setStatus(p, STATUS_ARCHIVED)} onDelete={() => hardDelete(p)} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <PostFormModal
        open={isModalOpen}
        onClose={() => setEditTarget(null)}
        post={editTarget === "new" ? null : editTarget}
      />
    </AppShell>
  );
}

function PostKebab({ post, onArchive, onDelete }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0 text-muted-foreground hover:bg-slate-100"
          title="More actions"
          aria-label="More actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-[0_24px_80px_rgba(15,23,42,0.12)]"
        >
          {post.status !== STATUS_ARCHIVED && (
            <DropdownMenu.Item
              onSelect={onArchive}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none transition-colors hover:bg-slate-50 focus:bg-slate-50"
            >
              <Archive className="h-4 w-4" /> Archive
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 outline-none transition-colors hover:bg-rose-50 focus:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" /> Delete…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
