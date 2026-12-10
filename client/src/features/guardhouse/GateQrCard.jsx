import { Copy, QrCode } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader } from "../../components/ui/Card";
import { ErrorState } from "../../components/ui/States";
import { useGateQr } from "./useGateQr";

// Admin view of the gate QR (copy or print the link). The kiosk has its own panel.
export function GateQrCard() {
  const { visitUrl, src, error, refetch, copyLink } = useGateQr();

  return (
    <Card>
      <CardHeader title="Gate QR code" description="Visitors scan this to open the check-in form. Always active." />
      {error ? (
        <ErrorState title="Gate code unavailable" error={error} onRetry={refetch} />
      ) : (
        <div className="flex flex-col items-center gap-4 p-4 sm:flex-row sm:p-5 2xl:flex-col">
          <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white p-1 2xl:h-56 2xl:w-56">
            {src ? (
              <img src={src} alt="Gate visitor check-in QR" className="h-full w-full" />
            ) : (
              <QrCode className="h-12 w-12 text-slate-300" aria-hidden="true" />
            )}
          </div>
          <div className="w-full min-w-0 space-y-1.5">
            <p className="text-[13px] font-medium text-slate-700">Visit link</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
                {visitUrl ?? "Loading…"}
              </code>
              <Button variant="secondary" size="sm" onClick={copyLink} disabled={!visitUrl} aria-label="Copy visit link">
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
