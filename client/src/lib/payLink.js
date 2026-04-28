// Build the public mock-pay URL for an invoice. Prefer VITE_PUBLIC_APP_URL
// (set per-environment in Vercel) so QR codes always embed the canonical
// production origin. Fall back to window.location.origin for local dev.
export function buildPayLink(paymentToken) {
  if (!paymentToken) return null;
  const envOrigin = import.meta.env.VITE_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  const origin = envOrigin || (typeof window !== "undefined" ? window.location.origin : "");
  if (!origin) return null;
  return `${origin}/pay/${paymentToken}`;
}
