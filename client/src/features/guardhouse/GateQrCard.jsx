import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { buildPayLink } from "../../lib/payLink";
import { useGatePass } from "./useGatePass";

function buildVisitLink(token) {
  if (!token) return null;
  const sample = buildPayLink("PLACEHOLDER");
  if (!sample) return null;
  return sample.replace("/pay/PLACEHOLDER", `/visit/${token}`);
}

// Standalone card that renders the persistent gate QR + a copy-link button.
// Reused on the Guard kiosk (where visitors scan it directly from the screen)
// and on the admin Visitor Logs page (so admins can copy/print the link).
export function GateQrCard({ size = "md" }) {
  const { data: gate, isLoading } = useGatePass();
  const [qrImage, setQrImage] = useState(null);

  const visitUrl = buildVisitLink(gate?.access_token);

  useEffect(() => {
    if (!visitUrl) return undefined;

    let cancelled = false;
    const px =
      size === "xl" ? 720 : size === "lg" ? 480 : size === "sm" ? 200 : 320;
    QRCode.toDataURL(visitUrl, { width: px, margin: 1, errorCorrectionLevel: "M" })
      .then((dataUrl) => {
        if (!cancelled) setQrImage({ visitUrl, dataUrl });
      })
      .catch(() => {
        if (!cancelled) setQrImage(null);
      });

    return () => {
      cancelled = true;
    };
  }, [visitUrl, size]);

  async function copyLink() {
    if (!visitUrl) return;
    try {
      await navigator.clipboard.writeText(visitUrl);
      toast.success("Visit link copied", { description: visitUrl });
    } catch {
      toast.info("Visit link", { description: visitUrl });
    }
  }

  const qrPx =
    size === "xl"
      ? "w-full max-w-[36rem] aspect-square"
      : size === "lg"
        ? "h-72 w-72 lg:h-80 lg:w-80"
        : size === "sm"
          ? "h-40 w-40"
          : "h-56 w-56";
  const currentQrDataUrl = qrImage?.visitUrl === visitUrl ? qrImage.dataUrl : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gate QR Code</CardTitle>
        <CardDescription>
          Visitors scan this to open the check-in form. Always active.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className={`${qrPx} rounded-2xl border border-slate-200 bg-white p-3 shadow-inner flex items-center justify-center`}>
          {isLoading || !currentQrDataUrl ? (
            <QrCode className="h-12 w-12 text-slate-300" />
          ) : (
            <img src={currentQrDataUrl} alt="Gate visitor check-in QR" className="h-full w-full" />
          )}
        </div>

        <div className="w-full space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Visit link
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
              {visitUrl ?? "Loading…"}
            </code>
            <Button variant="outline" size="sm" onClick={copyLink} disabled={!visitUrl}>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
