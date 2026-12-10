import { useMemo, useState } from "react";
import { Plus, Megaphone, Calendar, MoreHorizontal, Trash2, Archive } from "lucide-react";
import { toast } from "sonner";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AppShell } from "../../components/layout/AppShell";
import { Badge, StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FilterTabs } from "../../components/ui/FilterTabs";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { menuContent, menuItem } from "../../components/ui/tokens";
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
  return (
    <Badge tone={kind === KIND_EVENT ? "info" : "neutral"}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {kind === KIND_EVENT ? "Event" : "Announcement"}
    </Badge>
  );
}

export default function AdminPostsList() {
  const { data: posts = [], isLoading, error, refetch } = useCommunityPosts();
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

  const rowActions = (p) => (
    <div className="flex items-center justify-end gap-1">
      <Button size="sm" variant="secondary" onClick={() => setEditTarget(p)} aria-label={`Edit ${p.title}`}>
        Edit
      </Button>
      {p.status === STATUS_ACTIVE && (
        <Button size="sm" variant="ghost" onClick={() => setStatus(p, STATUS_CANCELLED)} aria-label={`${cancelVerbFor(p.kind)} ${p.title}`}>
          {cancelVerbFor(p.kind)}
        </Button>
      )}
      <PostKebab post={p} onArchive={() => setStatus(p, STATUS_ARCHIVED)} onDelete={() => hardDelete(p)} />
    </div>
  );

  const headerActions = (
    <Button onClick={() => setEditTarget("new")}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      New post
    </Button>
  );

  const unfiltered = kindFilter === "all" && statusFilter === "all";

  return (
    <AppShell
      title="Events & Announcements"
      subtitle="Post community events and announcements visible to residents in the portal."
      actions={headerActions}
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <FilterTabs label="Filter by type" options={KIND_TABS} value={kindFilter} onChange={setKindFilter} counts={counts.kind} />
          <FilterTabs label="Filter by status" options={STATUS_TABS} value={statusFilter} onChange={setStatusFilter} counts={counts.status} />
        </div>

        <Card className="overflow-hidden">
          {isLoading ? (
            <ListSkeleton rows={4} label="Loading posts" />
          ) : error ? (
            <ErrorState title="Could not load posts" error={error} onRetry={refetch} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={unfiltered ? "Nothing posted yet" : "No matches"}
              description={unfiltered ? 'Click "New post" to add an event or announcement.' : "No posts match the current filters."}
            />
          ) : (
            <>
              <ul className="divide-y divide-slate-100 md:hidden">
                {filtered.map((p) => (
                  <li key={p.id} className="space-y-2.5 px-4 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <KindChip kind={p.kind} />
                      <StatusBadge status={p.status} />
                    </div>
                    <div>
                      <p className="break-words text-sm font-medium text-slate-900">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {formatPostWhen(p)}
                        {p.kind === KIND_EVENT && p.location ? ` · ${p.location}` : ""}
                      </p>
                      {p.description && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{p.description}</p>}
                    </div>
                    {rowActions(p)}
                  </li>
                ))}
              </ul>

              <div className="hidden md:block">
                <Table>
                  <THead>
                    <tr>
                      <Th>Title</Th>
                      <Th>Type</Th>
                      <Th className="hidden xl:table-cell">When</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {filtered.map((p) => (
                      <Tr key={p.id}>
                        <Td className="w-full max-w-0">
                          <p className="truncate font-medium text-slate-900">{p.title}</p>
                          {p.kind === KIND_EVENT && p.location && <p className="truncate text-xs text-slate-500">{p.location}</p>}
                          <p className="text-xs text-slate-500 xl:hidden">{formatPostWhen(p)}</p>
                        </Td>
                        <Td><KindChip kind={p.kind} /></Td>
                        <Td className="hidden whitespace-nowrap text-slate-600 xl:table-cell">{formatPostWhen(p)}</Td>
                        <Td><StatusBadge status={p.status} /></Td>
                        <Td>{rowActions(p)}</Td>
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </div>
            </>
          )}
        </Card>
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
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button size="icon" variant="ghost" title="More actions" aria-label={`More actions for ${post.title}`}>
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className={cn("w-44", menuContent)}>
          {post.status !== STATUS_ARCHIVED && (
            <DropdownMenu.Item onSelect={onArchive} className={menuItem}>
              <Archive className="h-4 w-4 text-slate-500" aria-hidden="true" /> Archive
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item onSelect={onDelete} className={cn(menuItem, "text-red-700 data-[highlighted]:bg-red-50 data-[highlighted]:text-red-700")}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete…
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
