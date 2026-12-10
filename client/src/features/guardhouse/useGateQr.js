import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { buildPayLink } from "../../lib/payLink";
import { useGatePass } from "./useGatePass";

function buildVisitLink(token) {
  if (!token) return null;
  const sample = buildPayLink("PLACEHOLDER");
  return sample ? sample.replace("/pay/PLACEHOLDER", `/visit/${token}`) : null;
}

// The persistent gate QR: its link, a high-resolution image and copy action.
// A 1024px source with a quiet zone stays crisp on large and high-density screens.
export function useGateQr() {
  const gate = useGatePass();
  const [image, setImage] = useState(null);
  const visitUrl = buildVisitLink(gate.data?.access_token);

  useEffect(() => {
    if (!visitUrl) return undefined;
    let cancelled = false;
    QRCode.toDataURL(visitUrl, { width: 1024, margin: 2, errorCorrectionLevel: "M" })
      .then((src) => !cancelled && setImage({ visitUrl, src }))
      .catch(() => !cancelled && setImage(null));
    return () => {
      cancelled = true;
    };
  }, [visitUrl]);

  const copyLink = async () => {
    if (!visitUrl) return;
    try {
      await navigator.clipboard.writeText(visitUrl);
      toast.success("Visit link copied", { description: visitUrl });
    } catch {
      toast.info("Visit link", { description: visitUrl });
    }
  };

  return {
    visitUrl,
    src: image?.visitUrl === visitUrl ? image?.src : null,
    hoaName: gate.data?.hoa_name,
    isLoading: gate.isLoading,
    error: gate.error,
    refetch: gate.refetch,
    copyLink,
  };
}
