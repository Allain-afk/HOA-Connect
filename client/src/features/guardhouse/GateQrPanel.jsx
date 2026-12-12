import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Copy, Maximize2, PenLine, QrCode, X } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ErrorState } from "../../components/ui/States";
import { useGateQr } from "./useGateQr";

const STEPS = "Open your phone camera, point it at the code, then fill in the short form.";

function QrImage({ src, className }) {
  return (
    <div className={className}>
      {src ? (
        <img src={src} alt="Gate visitor check-in QR" className="h-full w-full" />
      ) : (
        <div role="status" className="flex h-full w-full items-center justify-center">
          <QrCode className="h-16 w-16 text-slate-300" aria-hidden="true" />
          <span className="sr-only">Preparing the gate code</span>
        </div>
      )}
    </div>
  );
}

// "Visitor screen" shows only the code, so a tablet can be turned towards a
// visitor without exposing earlier visitors' details.
export function GateQrPanel({ onManualCheckIn }) {
  const { src, visitUrl, hoaName, error, refetch, copyLink } = useGateQr();
  const [presenting, setPresenting] = useState(false);

  if (error) {
    return (
      <Card>
        <ErrorState title="Gate code unavailable. Check that your guard access is active." error={error} onRetry={refetch} />
      </Card>
    );
  }

  return (
    <Card className="flex flex-col items-center px-4 py-5 text-center sm:px-6">
      <h2 className="font-display text-2xl font-bold text-slate-900">Scan to check in</h2>
      <p className="mt-1 max-w-md text-sm text-slate-600">{STEPS}</p>
      <QrImage src={src} className="mt-4 aspect-square w-full max-w-[min(30rem,58vh)]" />
      <div className="mt-4 flex w-full max-w-md flex-col gap-2 min-[420px]:flex-row">
        <Button size="xl" className="min-[420px]:flex-1" onClick={() => setPresenting(true)} disabled={!src}>
          <Maximize2 className="h-5 w-5" aria-hidden="true" />
          Visitor screen
        </Button>
        <Button variant="secondary" size="xl" onClick={copyLink} disabled={!visitUrl}>
          <Copy className="h-5 w-5" aria-hidden="true" />
          Copy link
        </Button>
      </div>
      {onManualCheckIn && (
        <div className="mt-3 flex items-center justify-center">
          <Button variant="ghost" size="sm" onClick={onManualCheckIn}>
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Can’t scan QR? Manual entry
          </Button>
        </div>
      )}

      <Dialog.Root open={presenting} onOpenChange={setPresenting}>
        <Dialog.Portal>
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-4 overflow-auto bg-white p-4 text-center focus:outline-none"
          >
            <p className="text-sm font-semibold text-slate-600">{hoaName}</p>
            <Dialog.Title className="font-display text-3xl font-bold text-slate-900 sm:text-4xl">Scan to check in</Dialog.Title>
            <QrImage src={src} className="aspect-square h-[min(88vw,62dvh)] shrink-0" />
            <p className="max-w-lg text-base text-slate-700">{STEPS}</p>
            <Dialog.Close asChild>
              <Button variant="secondary" size="xl">
                <X className="h-5 w-5" aria-hidden="true" />
                Back to guard view
              </Button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Card>
  );
}
