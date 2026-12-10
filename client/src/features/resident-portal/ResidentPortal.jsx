import { useState } from "react";
import { UserX } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/ui/States";
import { useSignOut } from "../../components/ui/useSignOut";
import { getClosestInvoiceToCurrentPeriod } from "../../lib/invoiceSelection";
import { useAuthStore } from "../../store/authStore";
import { KIND_ANNOUNCEMENT, KIND_EVENT } from "../events/eventPostHelpers";
import { usePortalCommunityPosts } from "../events/useCommunityPosts";
import { useResidentPortalRealtime } from "../realtime/useHoaRealtime";
import { BillingView } from "./BillingView";
import { CommunityView } from "./CommunityView";
import { HomeView } from "./HomeView";
import { PayDialog } from "./PayDialog";
import { PortalShell } from "./PortalShell";
import { RequestDialog } from "./RequestDialog";
import { RequestsView } from "./RequestsView";
import { PORTAL_VIEWS, isOpenInvoice } from "./portalHelpers";
import { useMarkNotificationRead, usePortalData } from "./usePortalData";

function splitPosts(query) {
  const rows = query.data ?? [];
  const now = new Date();
  return {
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    announcements: rows.filter((post) => post.kind === KIND_ANNOUNCEMENT),
    events: rows
      .filter((post) => post.kind === KIND_EVENT && post.event_start && new Date(post.event_start) >= now)
      .sort((a, b) => new Date(a.event_start) - new Date(b.event_start)),
  };
}

export default function ResidentPortal() {
  const { profile } = useAuthStore();
  const signOut = useSignOut();
  const [searchParams] = useSearchParams();
  const view = PORTAL_VIEWS.includes(searchParams.get("view")) ? searchParams.get("view") : "home";

  const { resident, invoices, notifications, requests } = usePortalData();
  const posts = splitPosts(usePortalCommunityPosts(resident.data?.hoa_id, true));
  const markRead = useMarkNotificationRead();
  useResidentPortalRealtime(profile?.id, resident.data?.id);

  const [pay, setPay] = useState(null); // { invoiceId } while the dialog is open
  const [requestOpen, setRequestOpen] = useState(false);
  const [dismissed, setDismissed] = useState([]);

  const r = resident.data;
  if (!r) {
    return (
      <PortalShell view={view}>
        <Card>
          {resident.isLoading ? (
            <ListSkeleton rows={4} label="Loading resident portal" />
          ) : resident.error ? (
            <ErrorState title="Could not load your account" error={resident.error} onRetry={resident.refetch} />
          ) : (
            <EmptyState
              icon={UserX}
              title="Resident access not linked"
              description="Your sign-in is not connected to an active unit. Contact your HOA admin to finish the account setup."
              action={
                <Button variant="secondary" size="lg" onClick={signOut}>
                  Sign out
                </Button>
              }
            />
          )}
        </Card>
      </PortalShell>
    );
  }

  const openInvoices = (invoices.data ?? []).filter(isOpenInvoice);
  const payInvoice = openInvoices.find((invoice) => invoice.id === pay?.invoiceId) ?? getClosestInvoiceToCurrentPeriod(openInvoices);
  const notices = (notifications.data ?? []).filter((notice) => !dismissed.includes(notice.id));

  const openPay = (invoiceId) => setPay({ invoiceId });
  const dismiss = (id) => {
    setDismissed((previous) => [...previous, id]);
    // If the write fails the notice simply returns on the next load.
    markRead.mutate(id);
  };

  return (
    <PortalShell view={view} unit={r.unit_number} badges={{ home: notices.length }}>
      {view === "home" && (
        <HomeView
          resident={r}
          invoices={invoices}
          requests={requests}
          notices={notices}
          posts={posts}
          onDismiss={dismiss}
          onPay={openPay}
          onNewRequest={() => setRequestOpen(true)}
        />
      )}
      {view === "billing" && <BillingView resident={r} invoices={invoices} onPay={openPay} />}
      {view === "requests" && <RequestsView requests={requests} onNewRequest={() => setRequestOpen(true)} />}
      {view === "community" && <CommunityView posts={posts} />}

      <PayDialog open={!!pay} invoice={payInvoice} unit={r.unit_number} onClose={() => setPay(null)} />
      <RequestDialog open={requestOpen} resident={r} onClose={() => setRequestOpen(false)} />
    </PortalShell>
  );
}
